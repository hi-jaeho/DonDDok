# 기업 관계 데이터가 없는 국내 기업의
# 미등록 관계 기업 자동 선별

import time

from dart_relations import (
    connect_db,
    get_companies,
    get_company_key,
    get_dart_company_codes,
    collect_company_relations,
)

from dart_relations_batch import YEAR


# 1. 관계 데이터가 없는 국내 기업 조회
def get_missing_companies(connection):
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT DISTINCT
                c.company_id,
                c.name,
                c.dart_corp_code
            FROM companies c
            JOIN stocks s
                ON c.company_id = s.company_id
            WHERE s.country = 'KR'
              AND s.is_active = 1
              AND c.dart_corp_code IS NOT NULL
              AND NOT EXISTS (
                  SELECT 1
                  FROM company_relations r
                  WHERE r.company_id = c.company_id
                     OR r.related_company_id = c.company_id
              )
            ORDER BY c.company_id
        """)

        return cursor.fetchall()


# 2. 미등록 관계 기업 후보 추출
def find_candidates(
    company,
    relations,
    dart_companies,
    existing_codes,
    existing_names
):
    candidates = []
    seen = set()

    # 지분율이 높은 순서대로 정렬
    sorted_relations = sorted(
        relations,
        key=lambda item: item["ownership_ratio"] or 0,
        reverse=True
    )

    for relation in sorted_relations:
        name = relation["company_name"]
        key = get_company_key(name)

        # 기업명 유효성 확인
        if not key:
            continue

        # 기존 DB 기업명 제외
        if key in existing_names:
            continue

        # DART 공식 기업 목록 검색
        matches = dart_companies.get(key, [])

        # 동명이인 및 고유번호 미확인 기업 제외
        if len(matches) != 1:
            continue

        dart_company = matches[0]

        code = dart_company["dart_corp_code"]
        ticker = dart_company["ticker"]

        # 종목코드가 있는 기업 제외
        if ticker:
            continue

        # 기존 DB 기업 고유번호 제외
        if code in existing_codes:
            continue

        # 자기 자신 제외
        if code == company["dart_corp_code"]:
            continue

        # 지분율 검증
        ratio = relation["ownership_ratio"]

        if ratio is None or not 0 < ratio <= 100:
            continue

        # 공시 출처 및 기준일 확인
        if not relation["source_url"]:
            continue

        if not relation["reference_date"]:
            continue

        # 중복 관계 제외
        unique_key = (
            code,
            relation["relation_type"]
        )

        if unique_key in seen:
            continue

        seen.add(unique_key)

        candidates.append({
            **relation,
            "company_id": company["company_id"],
            "center_company_name": company["name"],
            "related_company_name": dart_company["name"],
            "related_dart_code": code
        })

    return candidates


# 3. 관계 유형별 주요 기업 선별
def select_candidates(candidates):
    selected = []

    for relation_type in (
        "SHAREHOLDER",
        "INVESTMENT"
    ):
        group = [
            item for item in candidates
            if item["relation_type"] == relation_type
        ]

        # 관계 유형별 최대 2개 기업 선정
        selected.extend(group[:2])

    return selected


# 4. 미등록 관계 기업 전체 수집
def collect_missing_relations():
    connection = connect_db()

    try:
        companies = get_companies(connection)
        targets = get_missing_companies(connection)

    finally:
        connection.close()

    # 4-1. 기존 DB 기업 고유번호 조회
    existing_codes = {
        company["dart_corp_code"]
        for company in companies
        if company["dart_corp_code"]
    }

    # 4-2. 기존 DB 기업명 조회
    existing_names = {
        get_company_key(company["name"])
        for company in companies
    }

    # 4-3. DART 기업 목록 조회
    print("DART 기업 목록 조회 중...")

    dart_companies = get_dart_company_codes()

    all_candidates = []
    empty = []
    failed = []

    print("=" * 60)
    print("미등록 관계 기업 후보 수집 시작")
    print("대상 기업:", len(targets))
    print("=" * 60)

    for index, company in enumerate(targets, start=1):
        name = company["name"]

        try:
            # 4-4. 기업별 공시 관계 조회
            relations = collect_company_relations(
                company["dart_corp_code"],
                YEAR
            )

            # 4-5. 미등록 기업 후보 추출
            candidates = find_candidates(
                company,
                relations,
                dart_companies,
                existing_codes,
                existing_names
            )

            # 4-6. 주요 관계 기업 선별
            selected = select_candidates(candidates)

            all_candidates.extend(selected)

            print(
                f"\n[{index}/{len(targets)}] "
                f"{name} | 후보 {len(selected)}건"
            )

            if not selected:
                empty.append(name)

            for item in selected:
                print(
                    "  ",
                    item["related_company_name"],
                    "|",
                    item["related_dart_code"],
                    "|",
                    item["relation_type"],
                    "|",
                    item["ownership_ratio"],
                    "%"
                )

        except RuntimeError as error:
            failed.append(name)

            print(
                f"{name} 조회 실패: {error}"
            )

            if any(
                text in str(error)
                for text in (
                    "인증키",
                    "사용한도",
                    "요청 제한",
                    "제한을 초과"
                )
            ):
                raise

        time.sleep(0.5)

    # 5. 후보 수집 결과 출력
    unique_codes = {
        item["related_dart_code"]
        for item in all_candidates
    }

    matched_count = len(targets) - len(empty) - len(failed)

    print("\n" + "=" * 60)
    print("미등록 관계 기업 후보 수집 결과")
    print("=" * 60)

    print("전체 대상 기업:", len(targets))
    print("관계 후보 확보 기업:", matched_count)
    print("관계 후보 없는 기업:", len(empty))
    print("조회 실패 기업:", len(failed))
    print("신규 기업 후보:", len(unique_codes))
    print("신규 관계 후보:", len(all_candidates))

    if empty:
        print("\n[관계 후보 없는 기업]")
        print(", ".join(empty))

    if failed:
        print("\n[조회 실패 기업]")
        print(", ".join(failed))

    return all_candidates


# 6. 미등록 관계 기업 후보 수집 실행
if __name__ == "__main__":
    collect_missing_relations()