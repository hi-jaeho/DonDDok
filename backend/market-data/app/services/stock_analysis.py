from datetime import datetime

import yfinance as yf

from app.services.market_data import cached
from app.services.yfinance import PriceProviderError, finite_number, positive_number

FRESH_SECONDS = 6 * 60 * 60
RETAIN_SECONDS = 7 * 24 * 60 * 60
ESTIMATE_PERIODS = ("0q", "+1q", "0y", "+1y")


def targets(ticker):
    raw = ticker.analyst_price_targets
    values = {key: positive_number(raw.get(key)) for key in ("low", "mean", "high")}
    return values if any(value is not None for value in values.values()) else None


def recommendations(ticker):
    summary = ticker.recommendations_summary
    current = summary.loc[summary["period"] == "0m"] if "period" in summary else summary.iloc[:0]
    if current.empty:
        return None
    row = current.iloc[0]
    values = {key: finite_number(row.get(key)) for key in ("strongBuy", "buy", "hold", "sell", "strongSell")}
    return values if any(value is not None for value in values.values()) else None


def estimate_rows(frame):
    rows = []
    for period in ESTIMATE_PERIODS:
        if period not in frame.index:
            continue
        row = frame.loc[period]
        average = finite_number(row.get("avg"))
        if average is not None:
            currency = row.get("currency")
            rows.append({
                "period": period,
                "average": average,
                "currency": currency if isinstance(currency, str) else None,
                "analysts": finite_number(row.get("numberOfAnalysts")),
            })
    return rows


def earnings(ticker):
    return estimate_rows(ticker.earnings_estimate)


def revenue(ticker):
    return estimate_rows(ticker.revenue_estimate)


def holders(ticker):
    result = []
    for row in ticker.institutional_holders.to_dict("records"):
        name = row.get("Holder")
        if not isinstance(name, str) or not name.strip():
            continue
        reported = row.get("Date Reported")
        fraction = finite_number(row.get("pctHeld"))
        if fraction is None:
            fraction = finite_number(row.get("% Out"))
        shares = finite_number(row.get("Shares"))
        result.append({
            "name": name,
            "reportedOn": reported.date().isoformat()
            if isinstance(reported, datetime) and reported == reported else None,
            "shares": int(shares) if shares is not None else None,
            "ownershipFraction": fraction,
        })
    result.sort(key=lambda row: row["shares"] if row["shares"] is not None else -1, reverse=True)
    return result[:5]


def get_analysis(symbol: str) -> dict:
    ticker = yf.Ticker(symbol)

    def read_section(loader):
        def load():
            try:
                return loader(ticker)
            except Exception as exc:
                raise PriceProviderError("Could not retrieve Yahoo Finance analysis.") from exc

        try:
            entry = cached(f"analysis:{loader.__name__}", symbol, FRESH_SECONDS, RETAIN_SECONDS, load)
        except PriceProviderError:
            return None
        return {"data": entry.value, **entry.metadata()} if entry.value else None

    return {
        "targets": read_section(targets),
        "recommendations": read_section(recommendations),
        "earnings": read_section(earnings),
        "revenue": read_section(revenue),
        "holders": read_section(holders),
    }
