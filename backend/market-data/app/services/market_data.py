from calendar import monthrange
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from json import dumps, loads
from time import monotonic, sleep, time
from typing import Generic, TypeVar
from uuid import uuid4

from redis.exceptions import RedisError

from app.cache.redis import client
from app.services.yfinance import (
    ClosingPrice,
    CompanyProfile,
    IncomeStatement,
    PriceProviderError,
    Quote,
    Valuation,
    fetch_closing_prices,
    fetch_company_profile,
    fetch_income_statement,
    fetch_quote,
    fetch_valuation,
)

T = TypeVar("T")
KEY_PREFIX = "donddok:market:v1"
LOCK_SECONDS = 90
WAIT_SECONDS = 8

SET_IF_OWNER = """
if redis.call('GET', KEYS[1]) == ARGV[1] then
    return redis.call('SET', KEYS[2], ARGV[2], 'EX', ARGV[3])
end
"""
RELEASE_LOCK = """
if redis.call('GET', KEYS[1]) == ARGV[1] then
    return redis.call('DEL', KEYS[1])
end
"""


@dataclass(frozen=True)
class CacheEntry(Generic[T]):
    value: T
    fetched_at: float
    stale: bool = False

    def metadata(self) -> dict[str, str | bool]:
        return {
            "fetchedAt": datetime.fromtimestamp(self.fetched_at, UTC).isoformat(),
            "stale": self.stale,
        }


def read_entry(key: str) -> CacheEntry | None:
    encoded = client.get(key)
    if encoded is None:
        return None
    record = loads(encoded)
    return CacheEntry(value=record["value"], fetched_at=record["fetchedAt"])


def cached(
    kind: str,
    symbol: str,
    fresh_seconds: int,
    retain_seconds: int,
    loader: Callable[[], T],
) -> CacheEntry[T]:
    key = f"{KEY_PREFIX}:{kind}:{symbol}"
    lock_key = f"{key}:lock"
    failure_key = f"{key}:retry"
    token = uuid4().hex
    deadline = monotonic() + WAIT_SECONDS

    try:
        while True:
            entry = read_entry(key)
            if entry and time() - entry.fetched_at < (fresh_seconds if entry.value else 30):
                return entry
            if client.exists(failure_key):
                if entry:
                    return CacheEntry(entry.value, entry.fetched_at, stale=True)
                raise PriceProviderError("Yahoo Finance refresh recently failed.")
            if client.set(lock_key, token, nx=True, ex=LOCK_SECONDS):
                break
            if entry:
                return CacheEntry(entry.value, entry.fetched_at, stale=True)
            if monotonic() >= deadline:
                raise PriceProviderError("Yahoo Finance refresh is still in progress.")
            sleep(0.1)
    except RedisError:
        return CacheEntry(loader(), time())

    try:
        # The previous owner may have refreshed between our read and lock acquisition.
        try:
            latest = read_entry(key)
            if latest:
                entry = latest
                if time() - entry.fetched_at < (fresh_seconds if entry.value else 30):
                    return entry
            if client.exists(failure_key):
                if entry:
                    return CacheEntry(entry.value, entry.fetched_at, stale=True)
                raise PriceProviderError("Yahoo Finance refresh recently failed.")
        except RedisError:
            pass

        try:
            value = loader()
        except PriceProviderError:
            try:
                client.eval(SET_IF_OWNER, 2, lock_key, failure_key, token, "1", 15)
            except RedisError:
                pass
            if entry:
                return CacheEntry(entry.value, entry.fetched_at, stale=True)
            raise

        # A temporary empty response should not replace a valid previous snapshot.
        if not value and entry and entry.value:
            try:
                client.eval(SET_IF_OWNER, 2, lock_key, failure_key, token, "1", 15)
            except RedisError:
                pass
            return CacheEntry(entry.value, entry.fetched_at, stale=True)

        fetched_at = time()
        payload = dumps({"value": value, "fetchedAt": fetched_at}, separators=(",", ":"))
        try:
            client.eval(SET_IF_OWNER, 2, lock_key, key, token, payload, retain_seconds if value else 30)
        except RedisError:
            pass
        return CacheEntry(value, fetched_at)
    finally:
        try:
            client.eval(RELEASE_LOCK, 1, lock_key, token)
        except RedisError:
            pass


def get_quote(symbol: str) -> CacheEntry[Quote | None]:
    return cached("quote", symbol, 60, 86400, lambda: fetch_quote(symbol))


def get_valuation(symbol: str) -> CacheEntry[Valuation | None]:
    return cached(
        "valuation", symbol, 900, 86400 * 7,
        lambda: fetch_valuation(symbol, lambda forex: get_quote(forex).value),
    )


def get_income_statement(symbol: str) -> CacheEntry[IncomeStatement | None]:
    return cached(
        "income-statement:v2", symbol, 86400, 86400 * 7,
        lambda: fetch_income_statement(symbol),
    )


def get_company_profile(symbol: str) -> CacheEntry[CompanyProfile | None]:
    return cached(
        "company-profile", symbol, 21600, 86400 * 7,
        lambda: fetch_company_profile(symbol),
    )


def get_closing_prices(symbol: str, period: str) -> CacheEntry[list[ClosingPrice]]:
    snapshot = cached("history:daily", symbol, 900, 86400 * 7, lambda: fetch_closing_prices(symbol))
    prices = snapshot.value
    if not prices or period == "1y":
        return snapshot

    if period == "5d":
        selected = prices[-5:]
    else:
        last_trade = date.fromisoformat(prices[-1]["date"])
        if period == "7d":
            cutoff = last_trade - timedelta(days=7)
        else:
            months = 1 if period == "1mo" else 3
            year, month = divmod(last_trade.year * 12 + last_trade.month - 1 - months, 12)
            month += 1
            cutoff = date(year, month, min(last_trade.day, monthrange(year, month)[1]))
        date_cutoff = cutoff.isoformat()
        selected = [price for price in prices if price["date"] >= date_cutoff]

    return CacheEntry(selected, snapshot.fetched_at, snapshot.stale)
