# 라우터는 HTTP 요청을 받고, 서비스에서 받은 결과를 HTTP 응답으로 바꿉니다.
# 예를 들어 GET /prices/AAPL이 들어오면 AAPL을 꺼내 시세 조회 함수에 넘깁니다.

from concurrent.futures import ThreadPoolExecutor
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Path, Query
from pydantic import StringConstraints

from app.services.market_data import (
    get_closing_prices,
    get_company_profile,
    get_income_statement,
    get_quote,
    get_valuation,
)
from app.services.stock_analysis import get_analysis
from app.services.yfinance import PriceProviderError

# prefix는 이 라우터의 공통 주소이고, tags는 /docs에서 API를 묶는 이름입니다.
router = APIRouter(prefix="/prices", tags=["prices"])


SYMBOL_PATTERN = r"^[A-Za-z0-9^][A-Za-z0-9.^=\-]{0,31}$"
QuoteSymbol = Annotated[str, StringConstraints(pattern=SYMBOL_PATTERN)]
quote_workers = ThreadPoolExecutor(max_workers=8)
valuation_workers = ThreadPoolExecutor(max_workers=4)
analysis_workers = ThreadPoolExecutor(max_workers=4)


def fetch_quote(symbol: str) -> dict | None:
    try:
        entry = get_quote(symbol)
        return {**entry.value, **entry.metadata()} if entry.value is not None else None
    except PriceProviderError:
        return None


@router.get("/quotes")
def read_quotes(
    symbols: Annotated[list[QuoteSymbol], Query(min_length=1, max_length=16)],
) -> dict[str, dict | None]:
    unique_symbols = list(dict.fromkeys(symbol.upper() for symbol in symbols))
    return dict(zip(unique_symbols, quote_workers.map(fetch_quote, unique_symbols)))


def fetch_valuation(symbol: str) -> dict | None:
    try:
        entry = get_valuation(symbol)
        return {**entry.value, **entry.metadata()} if entry.value is not None else None
    except PriceProviderError:
        return None


@router.get("/valuations")
def read_valuations(
    symbols: Annotated[list[QuoteSymbol], Query(min_length=1, max_length=16)],
) -> dict[str, dict | None]:
    unique_symbols = list(dict.fromkeys(symbol.upper() for symbol in symbols))
    return dict(zip(unique_symbols, valuation_workers.map(fetch_valuation, unique_symbols)))


@router.get("/analysis")
def read_analysis(
    symbols: Annotated[list[QuoteSymbol], Query(min_length=1, max_length=16)],
) -> dict[str, dict]:
    unique_symbols = list(dict.fromkeys(symbol.upper() for symbol in symbols))
    return dict(zip(unique_symbols, analysis_workers.map(get_analysis, unique_symbols)))


@router.get("/income-statement/{symbol}")
def read_income_statement(
    symbol: Annotated[str, Path(pattern=SYMBOL_PATTERN)],
):
    symbol = symbol.upper()
    try:
        entry = get_income_statement(symbol)
    except PriceProviderError as exc:
        raise HTTPException(status_code=502, detail="재무 서비스에 연결할 수 없습니다.") from exc
    if entry.value is None:
        raise HTTPException(status_code=404, detail="조회할 수 있는 손익 데이터가 없습니다.")
    return {"symbol": symbol, **entry.value, **entry.metadata()}


@router.get("/company-profile/{symbol}")
def read_company_profile(
    symbol: Annotated[str, Path(pattern=SYMBOL_PATTERN)],
):
    symbol = symbol.upper()
    try:
        entry = get_company_profile(symbol)
    except PriceProviderError as exc:
        raise HTTPException(status_code=502, detail="기업 정보 서비스에 연결할 수 없습니다.") from exc
    if entry.value is None:
        raise HTTPException(status_code=404, detail="조회할 수 있는 기업 개요가 없습니다.")
    return {"symbol": symbol, **entry.value, **entry.metadata()}


# /prices와 /{symbol}이 합쳐져 GET /prices/{symbol}이 됩니다.
# Yahoo 조회는 동기 방식입니다. FastAPI는 def로 선언한 경로 함수를 작업 스레드에서 실행합니다.
@router.get("/{symbol}")
def read_prices(
    # Path는 주소에서 symbol을 읽고 아래 패턴으로 검사합니다.
    # 첫 글자는 영문, 숫자, ^ 중 하나입니다. 뒤에는 점, 등호, 하이픈도 허용합니다.
    # 전체 길이는 1~32자입니다. 조건을 어기면 함수 실행 전에 FastAPI가 422를 반환합니다.
    # 예를 들어 AAPL, 005930.KS, ^GSPC, BRK-B를 입력할 수 있습니다.
    symbol: Annotated[str, Path(pattern=SYMBOL_PATTERN)],
    period: Literal["5d", "7d", "1mo", "3mo", "1y"] = "5d",
):
    # aapl을 AAPL로 바꿔 조회에 쓰는 값과 응답에 나가는 값을 통일합니다.
    symbol = symbol.upper()
    try:
        entry = get_closing_prices(symbol, period)
    # Yahoo에 요청을 보냈지만 오류가 나면 호출한 쪽에 502를 보냅니다.
    # 원인 예외는 연결해 두고, 응답에는 내부 오류 상세 대신 정해진 메시지를 보냅니다.
    except PriceProviderError as exc:
        raise HTTPException(status_code=502, detail="시세 서비스에 연결할 수 없습니다.") from exc

    # 서비스가 빈 목록을 반환하면 해당 티커에서 제공할 종가가 없다는 뜻입니다.
    if not entry.value:
        raise HTTPException(status_code=404, detail="조회할 수 있는 주가가 없습니다.")

    # FastAPI가 딕셔너리를 JSON으로 변환합니다. 각 행의 날짜는 YYYY-MM-DD로 나갑니다.
    return {"symbol": symbol, "prices": entry.value, **entry.metadata()}
