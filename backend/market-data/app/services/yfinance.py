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


class IncomeQuarter(TypedDict):
    periodEnd: str
    revenue: float | None
    grossProfit: float | None
    operatingIncome: float | None
    netIncome: float | None


class IncomeStatement(TypedDict):
    periodEnd: str
    periodType: str
    currency: str | None
    revenue: float
    costOfRevenue: float | None
    grossProfit: float | None
    operatingExpense: float | None
    sellingGeneralAdministrative: float | None
    researchDevelopment: float | None
    otherOperatingExpense: float | None
    operatingIncome: float | None
    nonOperatingIncome: float | None
    pretaxIncome: float | None
    taxProvision: float | None
    netIncome: float | None
    revenueYoyPercent: float | None
    operatingIncomeYoyPercent: float | None
    quarters: list[IncomeQuarter]


def fetch_income_statement(symbol: str) -> IncomeStatement | None:
    ticker = yf.Ticker(symbol)
    try:
        statement = ticker.quarterly_income_stmt
        period_type = "quarterly"
        if statement is None or statement.empty:
            statement = ticker.income_stmt
            period_type = "annual"
        if statement is None or statement.empty:
            return None

        columns = sorted(statement.columns, reverse=True)

        def amount(row: str, column: object) -> float | None:
            if row not in statement.index:
                return None
            return finite_number(statement.at[row, column])

        def first_amount(rows: tuple[str, ...], column: object) -> float | None:
            for row in rows:
                value = amount(row, column)
                if value is not None:
                    return value
            return None

        selected_index = None
        revenue = None
        for index, column in enumerate(columns):
            candidate = first_amount(("Total Revenue", "Operating Revenue"), column)
            if candidate is not None and candidate > 0:
                selected_index = index
                revenue = candidate
                break
        if selected_index is None or revenue is None:
            return None
        column = columns[selected_index]

        cost_of_revenue = amount("Cost Of Revenue", column)
        gross_profit = amount("Gross Profit", column)
        if gross_profit is None and cost_of_revenue is not None:
            gross_profit = revenue - cost_of_revenue
        if cost_of_revenue is None and gross_profit is not None:
            cost_of_revenue = revenue - gross_profit

        operating_income = first_amount(("Operating Income", "EBIT"), column)
        pretax_income = amount("Pretax Income", column)
        if operating_income is None and pretax_income is not None:
            other_non_operating = amount("Other Non Operating Income Expenses", column)
            if other_non_operating is not None:
                operating_income = pretax_income - other_non_operating

        operating_expense = amount("Operating Expense", column)
        if operating_expense is None and gross_profit is not None and operating_income is not None:
            operating_expense = gross_profit - operating_income

        sga = amount("Selling General And Administration", column)
        research_development = amount("Research And Development", column)
        other_operating_expense = None
        if operating_expense is not None and (sga is not None or research_development is not None):
            other_operating_expense = operating_expense - (sga or 0) - (research_development or 0)
            if abs(other_operating_expense) < 1:
                other_operating_expense = 0.0

        non_operating_income = None
        if pretax_income is not None and operating_income is not None:
            non_operating_income = pretax_income - operating_income

        def yoy_percent(rows: tuple[str, ...], current: float | None) -> float | None:
            offset = 4 if period_type == "quarterly" else 1
            prior_index = selected_index + offset
            if current is None or prior_index >= len(columns):
                return None
            prior = first_amount(rows, columns[prior_index])
            if prior is None or prior == 0:
                return None
            return (current - prior) / abs(prior) * 100

        currency = None
        try:
            currency = ticker.get_info().get("financialCurrency")
        except Exception:
            currency = None

        period_end = column.date().isoformat() if hasattr(column, "date") else str(column)[:10]
        quarters: list[IncomeQuarter] = [
            {
                "periodEnd": (
                    quarter_column.date().isoformat()
                    if hasattr(quarter_column, "date")
                    else str(quarter_column)[:10]
                ),
                "revenue": first_amount(("Total Revenue", "Operating Revenue"), quarter_column),
                "grossProfit": amount("Gross Profit", quarter_column),
                "operatingIncome": first_amount(
                    ("Operating Income", "EBIT"), quarter_column
                ),
                "netIncome": amount("Net Income", quarter_column),
            }
            for quarter_column in columns[selected_index:selected_index + 8]
            if first_amount(("Total Revenue", "Operating Revenue"), quarter_column) is not None
        ]
        return {
            "periodEnd": period_end,
            "periodType": period_type,
            "currency": currency,
            "revenue": revenue,
            "costOfRevenue": cost_of_revenue,
            "grossProfit": gross_profit,
            "operatingExpense": operating_expense,
            "sellingGeneralAdministrative": sga,
            "researchDevelopment": research_development,
            "otherOperatingExpense": other_operating_expense,
            "operatingIncome": operating_income,
            "nonOperatingIncome": non_operating_income,
            "pretaxIncome": pretax_income,
            "taxProvision": amount("Tax Provision", column),
            "netIncome": amount("Net Income", column),
            "revenueYoyPercent": yoy_percent(("Total Revenue", "Operating Revenue"), revenue),
            "operatingIncomeYoyPercent": yoy_percent(
                ("Operating Income", "EBIT"), operating_income
            ),
            "quarters": quarters,
        }
    except YFTickerMissingError:
        return None
    except Exception as exc:
        raise PriceProviderError("Could not retrieve Yahoo Finance income statement.") from exc


class CompanyNews(TypedDict):
    title: str
    publisher: str | None
    publishedAt: str | None


class CompanyProfile(TypedDict):
    sector: str | None
    industry: str | None
    businessSummary: str | None
    employees: float | None
    website: str | None
    news: list[CompanyNews]


def fetch_company_profile(symbol: str) -> CompanyProfile | None:
    ticker = yf.Ticker(symbol)
    try:
        info = ticker.get_info()
    except YFTickerMissingError:
        return None
    except Exception as exc:
        raise PriceProviderError("Could not retrieve Yahoo Finance company profile.") from exc
    if not info or not (info.get("longBusinessSummary") or info.get("sector")):
        return None

    news: list[CompanyNews] = []
    try:
        for item in ticker.news or []:
            content = item.get("content", item) if isinstance(item, dict) else {}
            title = content.get("title")
            if not isinstance(title, str) or not title.strip():
                continue
            provider = content.get("provider") or {}
            publisher = provider.get("displayName") if isinstance(provider, dict) else None
            published = content.get("pubDate") or content.get("displayTime")
            news.append({
                "title": title.strip(),
                "publisher": publisher if isinstance(publisher, str) else None,
                "publishedAt": published if isinstance(published, str) else None,
            })
            if len(news) >= 8:
                break
    except Exception:
        news = []

    def text(key: str) -> str | None:
        value = info.get(key)
        return value.strip() if isinstance(value, str) and value.strip() else None

    return {
        "sector": text("sector"),
        "industry": text("industry"),
        "businessSummary": text("longBusinessSummary"),
        "employees": finite_number(info.get("fullTimeEmployees")),
        "website": text("website"),
        "news": news,
    }
