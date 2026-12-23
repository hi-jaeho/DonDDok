# 기업 관계도 데이터 수집
# OpenDART 공시를 이용한 기업 간 지분 및 출자 관계 조회
# 기존 DB 기업 매칭 및 미등록 비상장 기업 후보 선별

import time

import os
import re
import io
import json
import zipfile
import pymysql
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

from getpass import getpass
from decimal import Decimal, InvalidOperation


# 1. DART API 기본 설정
DART_BASE_URL = "https://opendart.fss.or.kr/api"

# 사업보고서 코드
REPORT_CODE = "11011"


# 2. DART API 공통 요청
def request_dart(endpoint, corp_code, year):

    api_key = os.getenv("DART_API_KEY", "").strip()

    if len(api_key) != 40:
        raise ValueError("DART 인증키를 확인해주세요.")

    params = urllib.parse.urlencode({
        "crtfc_key": api_key,
        "corp_code": corp_code,
        "bsns_year": str(year),
        "reprt_code": REPORT_CODE
    })

    url = f"{DART_BASE_URL}/{endpoint}.json?{params}"

    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            data = json.load(response)

    except (OSError, ValueError):
        raise RuntimeError(
            "DART API 연결 또는 응답 처리 실패"
        ) from None

    # 2-1. 조회 결과가 없는 경우
    if data.get("status") == "013":
        return []

    # 2-2. API 오류 처리
    if data.get("status") != "000":
        raise RuntimeError(
            f"DART 조회 실패: {data.get('message')}"
        )

    return data.get("list", [])


# 3. 기업명 정제
# 주식회사 표기 및 불필요한 공백 제거
def normalize_company_name(name):

    if not name:
        return ""

    name = re.sub(r"주식회사|㈜|\(주\)", "", name)
    name = re.sub(r"\s+", " ", name)

    return name.strip()


# 4. 지분율 숫자 변환
# 미공개 수치는 임의로 0으로 처리하지 않음
def parse_ratio(value):

    if value is None:
        return None

    value = str(value).replace(",", "").replace("%", "").strip()

    if value in ("", "-"):
        return None

    try:
        ratio = Decimal(value)

        if not ratio.is_finite() or not 0 <= ratio <= 100:
            return None

        return ratio

    except InvalidOperation:
        return None


# 5. 공시 원문 URL 생성
def get_source_url(receipt_no):

    if not receipt_no:
        return None

    return (
        "https://dart.fss.or.kr/dsaf001/main.do"
        f"?rcpNo={receipt_no}"
    )


# 6. 주요 법인 주주 조회
# 관계 방향: 주주 기업 → 중심 기업
def get_shareholders(corp_code, year):

    items = request_dart(
        "hyslrSttus",
        corp_code,
        year
    )

    relations = []

    for item in items:

        name = (item.get("nm") or "").strip()
        stock_type = item.get("stock_knd")
        relation = item.get("relate")
        ratio = parse_ratio(
            item.get("trmend_posesn_stock_qota_rt")
        )
        receipt_no = item.get("rcept_no")

        # 6-1. 빈 데이터 및 합계 제외
        if not name or name in ("계", "합계"):
            continue

        # 6-2. 보통주 기준으로 조회
        if stock_type != "보통주":
            continue

        # 6-3. 특별계정 중복 표시 방지
        if "특별계정" in name:
            continue

        # 6-4. 법인 주주 후보만 선별
        if not any(
            text in name
            for text in ("㈜", "(주)", "주식회사")
        ):
            continue

        # 6-5. 유효한 지분율 및 출처 확인
        if ratio is None or ratio <= 0 or not receipt_no:
            continue

        # 6-6. 주주 관계 데이터 생성
        relations.append({
            "company_name": normalize_company_name(name),
            "relation_type": "SHAREHOLDER",
            "verification_status": "VERIFIED",
            "ownership_ratio": ratio,
            "source_provider": "OpenDART",
            "source_url": get_source_url(receipt_no),
            "evidence_text": (
                f"{relation}, 보통주 지분율 {ratio}%"
            ),
            "reference_date": item.get("stlm_dt")
        })

    return relations


# 7. 타법인 출자 현황 조회
# 관계 방향: 중심 기업 → 출자 대상 기업
def get_investments(corp_code, year):

    items = request_dart(
        "otrCprInvstmntSttus",
        corp_code,
        year
    )

    relations = []

    for item in items:

        name = (item.get("inv_prm") or "").strip()
        purpose = item.get("invstmnt_purps")
        ratio = parse_ratio(
            item.get("trmend_blce_qota_rt")
        )
        receipt_no = item.get("rcept_no")

        # 7-1. 빈 데이터 및 합계 제외
        if not name or name in ("계", "합계"):
            continue

        # 7-2. 투자조합 및 투자신탁 제외
        if any(
            text in name
            for text in ("투자조합", "투자신탁", "펀드")
        ):
            continue

        # 7-3. 지분율 및 출처 확인
        if ratio is None or ratio <= 0 or not receipt_no:
            continue

        # 7-4. 출자 관계 데이터 생성
        relations.append({
            "company_name": normalize_company_name(name),
            "relation_type": "INVESTMENT",
            "verification_status": "VERIFIED",
            "ownership_ratio": ratio,
            "source_provider": "OpenDART",
            "source_url": get_source_url(receipt_no),
            "evidence_text": (
                f"출자 목적: {purpose}, 기말 지분율 {ratio}%"
            ),
            "reference_date": item.get("stlm_dt")
        })

    return relations


# 8. 동일한 수집 결과 중복 제거
def remove_duplicates(relations):

    result = []
    seen = set()

    for relation in relations:

        key = (
            relation["company_name"],
            relation["relation_type"],
            relation["ownership_ratio"],
            relation["source_url"],
            relation["evidence_text"]
        )

        if key in seen:
            continue

        seen.add(key)
        result.append(relation)

    return result


# 9. 기업 관계 데이터 통합 수집
def collect_company_relations(corp_code, year):

    shareholders = get_shareholders(corp_code, year)
    investments = get_investments(corp_code, year)

    relations = shareholders + investments

    return remove_duplicates(relations)


# 10. MySQL 데이터베이스 연결
def connect_db():

    password = getpass("MySQL 비밀번호 입력: ")

    return pymysql.connect(
        host="127.0.0.1",
        port=3306,
        user="donddok",
        password=password,
        database="donddok",
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor
    )


# 11. 기존 DB 기업 목록 조회
def get_companies(connection):

    with connection.cursor() as cursor:

        cursor.execute("""
            SELECT
                company_id,
                name,
                dart_corp_code
            FROM companies
        """)

        return cursor.fetchall()


# 12. 기업명 비교를 위한 정규화
# 공백 및 영문 대소문자 차이 제거
def get_company_key(name):

    name = normalize_company_name(name)

    return name.replace(" ", "").lower()


# 13. 정식 법인명과 DART 고유번호 매핑
# 공시와 DB에서 동일 기업임을 확인한 경우만 등록
COMPANY_DART_CODES = {
    "삼성생명보험": "00126256",
    "삼성화재해상보험": "00139214",
}


# 13-1. DART 수집 기업과 DB 기업 매칭
def match_companies(relations, companies):

    company_map = {}
    dart_map = {}

    # DB 기업명 및 DART 고유번호 매핑
    for company in companies:

        key = get_company_key(company["name"])

        company_map.setdefault(key, []).append(company)

        if company["dart_corp_code"]:
            dart_map[company["dart_corp_code"]] = company

    matched = []
    unmatched = []

    for relation in relations:

        name = relation["company_name"]
        key = get_company_key(name)

        company = None

        # 13-2. DART 고유번호 우선 매칭
        dart_code = COMPANY_DART_CODES.get(name)

        if dart_code:
            company = dart_map.get(dart_code)

        # 13-3. 기업명 일치 여부 확인
        else:
            candidates = company_map.get(key, [])

            if len(candidates) == 1:
                company = candidates[0]

        # 13-4. 매칭 결과 분류
        if company is not None:

            matched.append({
                **relation,
                "related_company_id": company["company_id"],
                "db_company_name": company["name"],
                "dart_corp_code": company["dart_corp_code"]
            })

        else:
            unmatched.append(relation)

    return matched, unmatched


# 14. DART 전체 기업 고유번호 목록 조회
def get_dart_company_codes():

    api_key = os.getenv("DART_API_KEY", "").strip()

    if len(api_key) != 40:
        raise ValueError("DART 인증키를 확인해주세요.")

    params = urllib.parse.urlencode({
        "crtfc_key": api_key
    })

    url = f"{DART_BASE_URL}/corpCode.xml?{params}"

    try:
        # 14-1. DART 기업 목록 다운로드
        with urllib.request.urlopen(url, timeout=60) as response:
            data = response.read()

        # 14-2. ZIP 압축 해제 및 XML 데이터 변환
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            root = ET.fromstring(
                archive.read("CORPCODE.xml")
            )

    except (OSError, zipfile.BadZipFile, ET.ParseError, KeyError):
        raise RuntimeError(
            "DART 기업 목록 조회 실패"
        ) from None

    dart_companies = {}

    # 14-3. 기업명 기준 고유번호 목록 생성
    for item in root.findall("list"):

        name = item.findtext("corp_name", "").strip()
        code = item.findtext("corp_code", "").strip()
        ticker = item.findtext("stock_code", "").strip()

        # 기업명 및 8자리 DART 고유번호 유효성 확인
        if not name or not re.fullmatch(r"[0-9]{8}", code):
            continue

        key = get_company_key(name)

        dart_companies.setdefault(key, []).append({
            "name": name,
            "dart_corp_code": code,
            "ticker": ticker
        })

    return dart_companies


# 15. 미등록 기업 중 비상장 기업 후보 선별
def find_unregistered_companies(unmatched, companies):

    dart_companies = get_dart_company_codes()

    # 15-1. 기존 DB 기업 고유번호 목록 생성
    existing_codes = {
        company["dart_corp_code"]
        for company in companies
        if company["dart_corp_code"]
    }

    # 기존 기업명 목록 생성
    existing_names = {
        get_company_key(company["name"])
        for company in companies
    }

    candidates = {}

    for relation in unmatched:

        key = get_company_key(relation["company_name"])

        matches = dart_companies.get(key, [])

        # 15-2. 동일 기업명 중복 및 미확인 기업 제외
        if len(matches) != 1:
            continue

        company = matches[0]
        code = company["dart_corp_code"]

        # 15-3. 기존 등록 기업 제외
        if code in existing_codes or key in existing_names:
            continue

        # 15-4. 종목코드가 있는 기업 제외
        if company["ticker"]:
            continue

        # 15-5. 고유번호 기준 중복 후보 제거
        candidates[code] = company

    return list(candidates.values())

# 16. 기업 관계 데이터 수집 및 DB 매칭 테스트
if __name__ == "__main__":

    # 삼성전자 DART 고유번호
    corp_code = "00126380"

    # 조회 대상 사업연도
    year = 2025

    try:
        # 16-1. DART 기업 관계 수집
        relations = collect_company_relations(
            corp_code,
            year
        )

        # 16-2. DB 기업 목록 조회
        connection = connect_db()

        try:
            companies = get_companies(connection)

        finally:
            connection.close()

        # 16-3. 기업 자동 매칭
        matched, unmatched = match_companies(
            relations,
            companies
        )

        # 16-4. 매칭 결과 출력
        print("=" * 50)
        print("삼성전자 기업 관계 매칭 결과")
        print("=" * 50)

        print("수집 기업 관계:", len(relations))
        print("DB 등록 기업:", len(companies))
        print("매칭 성공:", len(matched))
        print("매칭 실패:", len(unmatched))

        # 16-5. 매칭 성공 기업 출력
        print("\n[매칭 성공 기업]")

        for item in matched:
            print(
                item["related_company_id"],
                item["db_company_name"],
                item["relation_type"],
                item["ownership_ratio"],
                "%"
            )

        # 16-6. 매칭 실패 기업 일부 출력
        print("\n[매칭 실패 기업 일부]")

        for item in unmatched[:10]:
            print(item["company_name"])

        # 16-7. 미등록 비상장 기업 후보 확인
        candidates = find_unregistered_companies(
            unmatched,
            companies
        )

        print("\n[미등록 비상장 기업 후보]")
        print("전체:", len(candidates), "건")

        for company in candidates:
            print(
                company["name"],
                company["dart_corp_code"]
            )

    except pymysql.MySQLError as error:
        print("DB 연결 또는 조회 실패:", error)

    except (ValueError, RuntimeError) as error:
        print("수집 실패:", error)