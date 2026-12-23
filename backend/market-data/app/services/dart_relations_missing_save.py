# 미등록 관계 기업 검증 및 DB 자동 등록

import os
import re
import json
import time
import urllib.parse
import urllib.request

from dart_relations import (
    connect_db,
    get_company_key,
    DART_BASE_URL,
)

from dart_relations_missing import collect_missing_relations

from dart_relations_save import (
    find_existing_relation,
    insert_relation,
    parse_reference_date,
)


# 1. DART 기업개황 조회
def get_company_info(corp_code):
    api_key = os.getenv("DART_API_KEY", "").strip()

    if len(api_key) != 40:
        raise ValueError("DART 인증키를 확인해주세요.")

    params = urllib.parse.urlencode({
        "crtfc_key": api_key,
        "corp_code": corp_code
    })

    url = f"{DART_BASE_URL}/company.json?{params}"

    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            data = json.load(response)

    except (OSError, ValueError):
        raise RuntimeError(
            "DART 기업개황 조회 실패"
        ) from None

    if data.get("status") == "013":
        return None

    if data.get("status") != "000":
        raise RuntimeError(
            f"DART 조회 실패: {data.get('message')}"
        )

    return data


# 2. 국내 비상장 기업 여부 검증
def verify_company(relation, info):
    if not info:
        return False

    code = relation["related_dart_code"]
    name = relation["related_company_name"]

    # DART 고유번호 일치 확인
    if info.get("corp_code") != code:
        return False

    # 공식 기업명 일치 확인
    if get_company_key(info.get("corp_name")) != get_company_key(name):
        return False

    # 기타법인 구분 확인
    if info.get("corp_cls") != "E":
        return False

    # 종목코드가 있는 기업 제외
    if (info.get("stock_code") or "").strip():
        return False

    # 국내 주소 확인
    address = (info.get("adres") or "").strip()

    if not re.match(
        r"^(서울|부산|대구|인천|광주|대전|울산|세종|"
        r"경기|강원|충북|충남|충청|전북|전남|전라|"
        r"경북|경남|경상|제주)",
        address
    ):
        return False

    # 공시 기준일 및 출처 확인
    if not parse_reference_date(relation["reference_date"]):
        return False

    if not relation["source_url"] or not relation["evidence_text"]:
        return False

    # 지분율 검증
    ratio = relation["ownership_ratio"]

    if ratio is None or not 0 < ratio <= 100:
        return False

    return True


# 3. 기존 기업 조회 및 신규 기업 등록
def get_or_create_company(cursor, relation):
    code = relation["related_dart_code"]
    name = relation["related_company_name"]

    # 3-1. DART 고유번호로 기존 기업 조회
    cursor.execute("""
        SELECT company_id, name
        FROM companies
        WHERE dart_corp_code = %s
    """, (code,))

    existing = cursor.fetchone()

    if existing:
        if get_company_key(existing["name"]) != get_company_key(name):
            raise ValueError(
                f"기존 기업명 불일치: {name}"
            )

        return existing["company_id"], False

    # 3-2. 동일 기업명 중복 등록 확인
    cursor.execute("""
        SELECT company_id
        FROM companies
        WHERE name = %s
        LIMIT 1
    """, (name,))

    if cursor.fetchone():
        return None, False

    # 3-3. 신규 비상장 기업 등록
    cursor.execute("""
        INSERT INTO companies (
            name,
            dart_corp_code
        )
        VALUES (%s, %s)
    """, (name, code))

    return cursor.lastrowid, True


# 4. 미등록 기업 및 관계 데이터 저장
def save_missing_relations(relations):
    connection = connect_db()

    company_count = 0
    relation_count = 0
    duplicate_count = 0
    excluded_count = 0

    try:
        connection.begin()

        with connection.cursor() as cursor:

            # 4-1. 동일 배치 중복 실행 방지
            cursor.execute("""
                SELECT GET_LOCK(
                    'donddok_dart_relations_save', 10
                ) AS acquired
            """)

            if cursor.fetchone()["acquired"] != 1:
                raise RuntimeError(
                    "다른 관계 저장 작업이 실행 중입니다."
                )

            for relation in relations:

                # 4-2. 기업 등록 또는 기존 기업 조회
                related_id, created = get_or_create_company(
                    cursor,
                    relation
                )

                if related_id is None:
                    excluded_count += 1
                    continue

                if related_id == relation["company_id"]:
                    excluded_count += 1
                    continue

                if created:
                    company_count += 1

                # 4-3. 관계 데이터에 기업 ID 연결
                item = {
                    **relation,
                    "related_company_id": related_id
                }

                # 4-4. 기존 관계 중복 확인
                if find_existing_relation(cursor, item):
                    duplicate_count += 1
                    continue

                # 4-5. 신규 기업 관계 등록
                insert_relation(cursor, item)

                relation_count += 1

                print(
                    "[등록]",
                    relation["center_company_name"],
                    "→",
                    relation["related_company_name"],
                    "|",
                    relation["relation_type"],
                    "|",
                    relation["ownership_ratio"],
                    "%"
                )

        # 4-6. 전체 작업 성공 시 DB 반영
        connection.commit()

    except Exception:
        connection.rollback()
        print("저장 오류 발생으로 전체 변경 취소")
        raise

    finally:
        connection.close()

    # 5. DB 저장 결과 출력
    print("\n" + "=" * 60)
    print("미등록 기업 및 관계 데이터 저장 결과")
    print("=" * 60)
    print("신규 기업 등록:", company_count)
    print("신규 관계 등록:", relation_count)
    print("기존 관계 중복:", duplicate_count)
    print("중복 기업명 등 제외:", excluded_count)
    print("DB 저장 완료")


# 6. 미등록 기업 수집 및 기업개황 검증
def run():
    candidates = collect_missing_relations()

    if not candidates:
        print("등록 가능한 신규 기업 후보가 없습니다.")
        return

    verified = []
    rejected = []

    print("\n" + "=" * 60)
    print("DART 기업개황 검증 시작")
    print("=" * 60)

    for index, relation in enumerate(candidates, start=1):
        code = relation["related_dart_code"]
        name = relation["related_company_name"]

        info = get_company_info(code)

        if verify_company(relation, info):
            verified.append(relation)

            print(
                f"[{index}/{len(candidates)}] "
                f"{name} 검증 통과"
            )

        else:
            rejected.append(name)

            print(
                f"[{index}/{len(candidates)}] "
                f"{name} 검증 제외"
            )

        time.sleep(0.3)

    # 6-1. 기업개황 검증 결과 출력
    print("\n" + "=" * 60)
    print("기업개황 검증 결과")
    print("=" * 60)
    print("전체 후보:", len(candidates))
    print("검증 통과:", len(verified))
    print("검증 제외:", len(rejected))

    if rejected:
        print("제외 기업:", ", ".join(rejected))

    # 6-2. 검증 통과 기업만 DB 등록
    if verified:
        save_missing_relations(verified)
    else:
        print("등록 가능한 기업이 없습니다.")


# 7. 전체 작업 실행
if __name__ == "__main__":
    run()