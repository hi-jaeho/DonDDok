# Yahoo Finance에 시세를 요청하고, 응답에서 날짜와 종가만 추립니다.
# HTTP 상태 코드와 응답 메시지는 이 함수를 호출하는 라우터가 결정합니다.

from collections.abc import Callable
from datetime import datetime
from math import isfinite
from numbers import Real
from typing import TypedDict
from zoneinfo import ZoneInfo

# 여기서 불러오는 yfinance는 requirements.txt로 설치한 외부 패키지입니다.
# 프로젝트에 있는 이 파일의 전체 모듈 이름은 app.services.yfinance입니다.
import yfinance as yf
from yfinance.exceptions import YFTickerMissingError


# 하루치 종가를 담는 딕셔너리의 키와 값 타입을 정의합니다.
# date는 거래일이고, close는 해당 거래일의 종가입니다.
class ClosingPrice(TypedDict):
    date: str
    close: float


# 외부 시세 조회 중 오류가 났음을 라우터에 전달하는 예외입니다.
class PriceProviderError(Exception):
    """Yahoo Finance did not complete the request."""


# symbol은 Yahoo Finance에서 사용하는 티커입니다. 예를 들어 애플은 AAPL입니다.
# 조회할 데이터가 없으면 빈 목록을 반환하고, 조회 자체가 실패하면 예외를 발생시킵니다.
def fetch_closing_prices(symbol: str) -> list[ClosingPrice]:
    try:
        # interval=1d는 거래일별 가격을 반환합니다.
        # auto_adjust=False는 yfinance가 OHLC 값을 자동으로 보정하지 않도록 설정합니다.
        # raise_errors=True는 조회 중 생긴 오류를 아래 except에서 처리할 수 있게 합니다.
        history = yf.Ticker(symbol).history(
            period="1y", interval="1d", auto_adjust=False, raise_errors=True, timeout=6
        )
    # yfinance가 이 티커의 시세에 필요한 데이터를 찾지 못했을 때 빈 목록으로 처리합니다.
    except YFTickerMissingError:
        return []
    # 조회 중 발생한 그 밖의 오류는 하나의 예외 타입으로 감쌉니다.
    # from exc는 원래 오류를 보존해 문제가 생겼을 때 원인을 추적할 수 있게 합니다.
    except Exception as exc:
        raise PriceProviderError("Could not retrieve Yahoo Finance data.") from exc

    # history는 pandas 표입니다. 행이 없다면 Close 열에 접근하기 전에 반환합니다.
    if history.empty:
        return []

    # Close 열에서 종가가 비어 있는 행을 건너뛰고 날짜와 숫자만 모읍니다.
    # 표의 날짜 인덱스에서 시각을 빼고, 종가는 Python의 float로 변환합니다.
    return [
        {"date": timestamp.date().isoformat(), "close": float(close)}
        for timestamp, close in history["Close"].dropna().sort_index().items()
        if isfinite(close) and close > 0
    ]


class Quote(TypedDict):
    price: float
    changePercent: float | None
    changeAmount: float | None


def fetch_quote(symbol: str) -> Quote | None:
    ticker = yf.Ticker(symbol)
    try:
        history = ticker.history(
            period="5d", interval="1d", auto_adjust=False, raise_errors=True, timeout=4
        )
        if history.empty:
            return None
        closes = history["Close"].dropna().sort_index()
        if closes.empty:
            return None

        # history() also loads Yahoo's chart metadata for the same symbol.
        metadata = ticker.history_metadata
        last_price = float(metadata.get("regularMarketPrice") or closes.iloc[-1])
        last_trade = metadata.get("regularMarketTime")
        last_date = closes.index[-1].date()
        if isinstance(last_trade, (int, float)) and last_trade > 0:
            exchange_tz = metadata.get("exchangeTimezoneName")
            if exchange_tz:
                last_date = datetime.fromtimestamp(last_trade, ZoneInfo(exchange_tz)).date()

        if not isfinite(last_price) or last_price <= 0:
            return None

        previous_closes = closes[closes.index.date < last_date]
        previous_close = float(previous_closes.iloc[-1]) if not previous_closes.empty else None
        change_amount = None
        change_percent = None
        if previous_close is not None and isfinite(previous_close) and previous_close > 0:
            change_amount = last_price - previous_close
            change_percent = change_amount / previous_close * 100

        return {"price": last_price, "changePercent": change_percent, "changeAmount": change_amount}
    except YFTickerMissingError:
        return None
    except Exception as exc:
        raise PriceProviderError("Could not retrieve Yahoo Finance data.") from exc


class Valuation(TypedDict):
    marketCapKrw: float | None
    trailingPe: float | None
    priceToBook: float | None
    returnOnEquityPercent: float | None
    dividendYieldPercent: float | None


def fetch_valuation(symbol: str, quote_lookup: Callable[[str], Quote | None]) -> Valuation | None:
    try:
        info = yf.Ticker(symbol).get_info()
    except YFTickerMissingError:
        return None
    except Exception as exc:
        raise PriceProviderError("Could not retrieve Yahoo Finance valuation.") from exc

    market_cap = positive_number(info.get("marketCap"))
    trailing_pe = positive_number(info.get("trailingPE"))
    currency = info.get("currency")
    market_cap_krw = None
    if market_cap is not None:
        if currency == "KRW":
            market_cap_krw = market_cap
        elif currency in ("USD", "JPY"):
            try:
                rate = quote_lookup(f"{currency}KRW=X")
            except PriceProviderError:
                rate = None
            if rate is not None:
                market_cap_krw = market_cap * rate["price"]

    roe = finite_number(info.get("returnOnEquity"))
    # Yahoo provides the trailing yield as a fraction and the indicative yield as a percentage.
    trailing_yield = finite_number(info.get("trailingAnnualDividendYield"))
    dividend_yield = trailing_yield * 100 if trailing_yield is not None else finite_number(info.get("dividendYield"))
    return {
        "marketCapKrw": market_cap_krw,
        "trailingPe": trailing_pe,
        "priceToBook": positive_number(info.get("priceToBook")),
        "returnOnEquityPercent": roe * 100 if roe is not None else None,
        "dividendYieldPercent": dividend_yield,
    }


def finite_number(value: object) -> float | None:
    if isinstance(value, Real) and isfinite(value):
        return float(value)
    return None


def positive_number(value: object) -> float | None:
    number = finite_number(value)
    return number if number is not None and number > 0 else None
