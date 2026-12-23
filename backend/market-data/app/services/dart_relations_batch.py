# 국내 기업 관계 데이터 일괄 수집 및 DB 매칭
# OpenDART 고유번호와 기업명을 활용한 관계 기업 매칭

import time

from dart_relations import (
    connect_db,
    get_companies,
    collect_company_relations,
    get_dart_company_codes,
    get_company_key,
    COMPANY_DART_CODES,
)


# 1. 공시 조회 기준 연도
YEAR = 2025


# 2. DART 고유번호가 등록된 국내 상장기업 조회
def get_target_companies(connection):
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT DISTINCT
                c.company_id,
                c.name,
                c.dart_corp_code
            FROM companies c
            JOIN stocks s
                ON c.company_id = s.company_id
            WHERE c.dart_corp_code IS NOT NULL
                AND c.dart_corp_code REGEXP '^[0-9]{8}$'
                AND s.country = 'KR'
                AND s.is_active = 1
            ORDER BY c.company_id
        """)

        return cursor.fetchall()


# 2-1. DB 기업 고유번호 및 기업명 조회 목록 생성
def create_company_maps(companies):
    code_map = {}
    name_map = {}

    for company in companies:
        code = company["dart_corp_code"]
        key = get_company_key(company["name"])

        if code:
            code_map[code] = company

        if key:
            name_map.setdefault(key, []).append(company)

    return code_map, name_map


# 2-2. DART 고유번호 및 기업명 기반 매칭
def match_by_dart(relations, code_map, name_map, dart_companies):
    matched = []
    unmatched = []

    for relation in relations:
        name = relation["company_name"]
        key = get_company_key(name)

        company = None
        match_method = None

        # 기존에 확인한 기업별 고유번호 조회
        manual_code = COMPANY_DART_CODES.get(name)

        # DART 공식 기업명으로 고유번호 검색
        candidates = dart_companies.get(key, [])

        codes = {
            item["dart_corp_code"]
            for item in candidates
        }

        # DB 기업명 검색
        db_candidates = name_map.get(key, [])

        # 기존에 검증한 기업별 고유번호 우선 사용
        if manual_code:
            company = code_map.get(manual_code)
            match_method = "MANUAL_CODE"

        # DART 기업 고유번호가 하나인 경우 매칭
        elif len(codes) == 1:
            dart_code = next(iter(codes))
            company = code_map.get(dart_code)
            match_method = "DART_CODE"

        # DART 고유번호가 없고 DB 기업명이 유일한 경우
        elif not codes and len(db_candidates) == 1:
            company = db_candidates[0]
            match_method = "NAME"

        # 매칭 성공 및 실패 분리
        if company is not None:
            matched.append({
                **relation,
                "related_company_id": company["company_id"],
                "db_company_name": company["name"],
                "dart_corp_code": company["dart_corp_code"],
                "match_method": match_method
            })
        else:
            unmatched.append(relation)

    return matched, unmatched


# 3. 자기 자신과의 관계 및 중복 관계 제외
def filter_relations(company_id, relations):
    result = []
    seen = set()

    for relation in relations:
        related_id = relation["related_company_id"]

        # 자기 자신과의 관계 제외
        if company_id == related_id:
            continue

        # 동일한 공시 관계 중복 확인
        key = (
            related_id,
            relation["relation_type"],
            relation["reference_date"],
            relation["source_url"],
            relation["ownership_ratio"]
        )

        if key in seen:
            continue

        seen.add(key)

        result.append({
            **relation,
            "company_id": company_id
        })

    return result


# 4. 국내 기업 전체 관계 데이터 수집
def collect_all_relations():
    connection = connect_db()

    try:
        # 4-1. 기존 DB 기업 및 수집 대상 기업 조회
        companies = get_companies(connection)
        targets = get_target_companies(connection)

    finally:
        connection.close()

    # 4-2. DB 기업 조회 목록 생성
    code_map, name_map = create_company_maps(companies)

    # 4-3. DART 전체 기업 고유번호 목록 1회 조회
    print("DART 기업 목록 조회 중...")

    dart_companies = get_dart_company_codes()

    print("DART 기업명 등록 수:", len(dart_companies))

    # 4-4. 매칭 방식별 통계
    code_matches = 0
    name_matches = 0

    # 4-5. 수집 결과 관리
    all_relations = []
    failed = []
    empty = []

    total_collected = 0
    total_unmatched = 0
    total_excluded = 0

    print("=" * 60)
    print("국내 기업 관계 데이터 일괄 수집 시작")
    print("조회 기준 연도:", YEAR)
    print("수집 대상 기업:", len(targets))
    print("=" * 60)

    for index, company in enumerate(targets, start=1):
        company_id = company["company_id"]
        name = company["name"]
        corp_code = company["dart_corp_code"]

        try:
            # 4-6. 주주 및 타법인 출자 현황 조회
            relations = collect_company_relations(
                corp_code,
                YEAR
            )

            # 4-7. DART 고유번호 및 기업명 기반 매칭
            matched, unmatched = match_by_dart(
                relations,
                code_map,
                name_map,
                dart_companies
            )

            # 4-8. 자기 자신 및 중복 관계 제외
            filtered = filter_relations(
                company_id,
                matched
            )

            # 4-9. 고유번호 기반 매칭 건수 집계
            code_matches += sum(
                1 for item in filtered
                if item["match_method"] in (
                    "DART_CODE",
                    "MANUAL_CODE"
                )
            )

            # 4-10. 기업명 기반 매칭 건수 집계
            name_matches += sum(
                1 for item in filtered
                if item["match_method"] == "NAME"
            )

            # 4-11. 전체 수집 결과 저장
            all_relations.extend(filtered)

            total_collected += len(relations)
            total_unmatched += len(unmatched)
            total_excluded += len(matched) - len(filtered)

            # 매칭된 관계가 없는 기업 별도 관리
            if not filtered:
                empty.append(name)

            print(
                f"[{index}/{len(targets)}] "
                f"{name} | "
                f"수집 {len(relations)}건 | "
                f"매칭 {len(filtered)}건"
            )

        except ValueError:
            # 인증키 오류 등 잘못된 설정 발생 시 중단
            raise

        except RuntimeError as error:
            # 기업별 데이터 조회 실패 처리
            failed.append(name)

            print(
                f"[{index}/{len(targets)}] "
                f"{name} 수집 실패: {error}"
            )

            # 인증 오류 또는 호출 한도 초과 시 중단
            if any(
                word in str(error)
                for word in (
                    "인증키",
                    "사용한도",
                    "제한을 초과",
                    "요청 제한",
                    "사용 제한"
                )
            ):
                raise

        # 4-12. 기업별 API 요청 간격 설정
        time.sleep(0.5)

    # 5. 전체 수집 결과 출력
    print("\n" + "=" * 60)
    print("기업 관계 데이터 수집 결과")
    print("=" * 60)

    print("전체 대상 기업:", len(targets))
    print("조회 성공 기업:", len(targets) - len(failed))
    print("조회 실패 기업:", len(failed))

    print(
        "관계 매칭 기업:",
        len(targets) - len(failed) - len(empty)
    )

    print("매칭 관계 없는 기업:", len(empty))
    print("전체 수집 관계:", total_collected)
    print("DB 매칭 관계:", len(all_relations))
    print("고유번호 매칭:", code_matches)
    print("기업명 매칭:", name_matches)
    print("미매칭 관계:", total_unmatched)
    print("중복 및 자기 관계 제외:", total_excluded)

    # 5-1. 조회 실패 기업 출력
    if failed:
        print("\n[조회 실패 기업]")
        print(", ".join(failed))

    # 5-2. 매칭 관계가 없는 기업 출력
    if empty:
        print("\n[매칭 관계 없는 기업]")
        print(", ".join(empty))

    # 5-3. 기업명으로만 매칭된 기업 확인
    if name_matches:
        print("\n[기업명 매칭 검증 필요 목록]")

        for relation in all_relations:
            if relation["match_method"] == "NAME":
                print(
                    relation["company_name"],
                    "→",
                    relation["db_company_name"],
                    "|",
                    relation["relation_type"]
                )

    return all_relations


# 6. 국내 기업 관계 데이터 일괄 수집 실행
if __name__ == "__main__":
    collect_all_relations()