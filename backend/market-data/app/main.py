# 시세 서비스의 시작점입니다.
# market-data 폴더에서 .venv/bin/python -m uvicorn app.main:app --reload 로 실행합니다.
# app.main은 app/main.py 모듈이고, 콜론 뒤의 app은 아래 FastAPI 객체입니다.

from fastapi import FastAPI

from app.routers import prices

# HTTP 요청을 받아 등록된 함수에 전달하는 FastAPI 앱을 생성합니다.
app = FastAPI()
# prices.py에서 정의한 주소를 이 앱에 등록합니다.
# 등록이 끝나면 GET /prices/AAPL 같은 요청을 받을 수 있습니다.
app.include_router(prices.router)


# 브라우저에서 /에 접속했을 때 서버가 응답하는지 확인하는 주소입니다.
# Yahoo Finance에 연결하지 않으므로 시세 조회 상태는 /prices/AAPL로 확인합니다.
@app.get("/")
def read_root():
    return {"message": "Hi"}
