# 기업 관계 데이터 DB 저장
# 고유번호 기반 매칭 관계 저장 및 중복 등록 방지

from datetime import date, datetime

from dart_relations import connect_db
from dart_relations_batch import collect_all_relations


# 1. 공시 기준일 변환
def parse_reference_date(value):
    if isinstance(value, date):
        return value

    if not value:
        return None

    for date_format in (
        "%Y-%m-%d",
        "%Y%m%d",
        "%Y.%m.%d"
    ):
        try:
            return datetime.strptime(
                str(value).strip(),
                date_format
            ).date()

        except ValueError:
            continue

    return None


# 2. 저장 대상 기업 관계 검증
def validate_relation(relation):
    # 고유번호 기반 매칭만 저장
    if relation["match_method"] not in (
        "DART_CODE",
        "MANUAL_CODE"
    ):
        return False

    # 자기 자신과의 관계 제외
    if relation["company_id"] == relation["related_company_id"]:
        return False

    # 주주 및 출자 관계만 저장
    if relation["relation_type"] not in (
        "SHAREHOLDER",
        "INVESTMENT"
    ):
        return False

    # 지분율 유효성 확인
    ratio = relation["ownership_ratio"]

    if ratio is None or not 0 < ratio <= 100:
        return False

    # 공시 출처 확인
    if not relation["source_url"]:
        return False

    if not relation["evidence_text"]:
        return False

    # 공시 기준일 확인
    if not parse_reference_date(relation["reference_date"]):
        return False

    return True


# 3. 기존 기업 관계 등록 여부 확인
def find_existing_relation(cursor, relation):
    cursor.execute("""
        SELECT
            relation_id,
            ownership_ratio
        FROM company_relations
        WHERE company_id = %s
          AND related_company_id = %s
          AND relation_type = %s
          AND reference_date = %s
        LIMIT 1
    """, (
        relation["company_id"],
        relation["related_company_id"],
        relation["relation_type"],
        parse_reference_date(relation["reference_date"])
    ))

    return cursor.fetchone()


# 4. 신규 기업 관계 등록
def insert_relation(cursor, relation):
    cursor.execute("""
        INSERT INTO company_relations (
            company_id,
            related_company_id,
            relation_type,
            verification_status,
            ownership_ratio,
            source_provider,
            source_url,
            evidence_text,
            reference_date
        )
        VALUES (
            %s, %s, %s, %s, %s,
            %s, %s, %s, %s
        )
    """, (
        relation["company_id"],
        relation["related_company_id"],
        relation["relation_type"],
        relation["verification_status"],
        relation["ownership_ratio"],
        relation["source_provider"],
        relation["source_url"],
        relation["evidence_text"],
        parse_reference_date(relation["reference_date"])
    ))


# 5. 기업 관계 데이터 일괄 저장
def save_relations(relations):
    connection = connect_db()

    inserted = 0
    duplicated = 0
    excluded = 0
    conflicts = 0

    try:
        with connection.cursor() as cursor:

            # 동일 배치 프로그램 동시 실행 방지
            cursor.execute("""
                SELECT GET_LOCK(
                    'donddok_dart_relations_save', 10
                ) AS acquired
            """)

            if cursor.fetchone()["acquired"] != 1:
                raise RuntimeError(
                    "다른 기업 관계 저장 작업이 실행 중입니다."
                )

            for relation in relations:

                # 5-1. 저장 대상 검증
                if not validate_relation(relation):
                    excluded += 1
                    continue

                # 5-2. 기존 데이터 확인
                existing = find_existing_relation(
                    cursor,
                    relation
                )

                # 5-3. 기존 데이터 중복 및 충돌 확인
                if existing is not None:
                    if (
                        existing["ownership_ratio"]
                        != relation["ownership_ratio"]
                    ):
                        conflicts += 1

                        print(
                            "[지분율 확인 필요]",
                            relation["company_id"],
                            relation["db_company_name"],
                            existing["ownership_ratio"],
                            "→",
                            relation["ownership_ratio"]
                        )
                    else:
                        duplicated += 1

                    continue

                # 5-4. 신규 데이터 등록
                insert_relation(cursor, relation)
                inserted += 1

            # 전체 저장 성공 시 DB 반영
            connection.commit()

    except Exception:
        # 저장 중 오류 발생 시 전체 변경 취소
        connection.rollback()
        raise

    finally:
        # 연결 종료 시 DB 잠금 자동 해제
        connection.close()

    # 6. 저장 결과 출력
    print("\n" + "=" * 60)
    print("기업 관계 데이터 DB 저장 결과")
    print("=" * 60)

    print("전체 매칭 관계:", len(relations))
    print("신규 등록:", inserted)
    print("기존 중복:", duplicated)
    print("검증 제외:", excluded)
    print("지분율 충돌:", conflicts)
    print("DB 저장 완료")


# 7. 기업 관계 수집 및 저장 실행
if __name__ == "__main__":
    relations = collect_all_relations()

    if relations:
        save_relations(relations)
    else:
        print("저장 가능한 기업 관계가 없습니다.")