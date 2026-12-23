# 사업보고서 거래 근거와 기존 DB 기업 자동 매칭

import re
import json

from pathlib import Path

from dart_relations import connect_db, get_companies
from dart_relations_batch import YEAR


# 1. 수집된 사업보고서 데이터 경로
DATA_DIR = Path.home() / "donddok-data"

INPUT_PATH = DATA_DIR / f"dart_trade_{YEAR}.json"
OUTPUT_PATH = DATA_DIR / f"dart_trade_matched_{YEAR}.json"


# 2. 기업별 공시 표기명 관리
COMPANY_ALIASES = {
    "APPLE": ["Apple", "애플"],
    "ALPHABET": ["Alphabet", "알파벳"],
    "QUALCOMM": ["Qualcomm", "퀄컴"],
    "NVIDIA": ["NVIDIA", "엔비디아"],
    "TESLA INC": ["Tesla", "테슬라"],
    "MICROSOFT": ["Microsoft", "마이크로소프트"],
    "삼성생명": ["삼성생명보험"],
    "삼성화재": ["삼성화재해상보험"],
    "현대차": ["현대자동차"],
    "기아": ["기아자동차"],
    "SK하이닉스": ["에스케이하이닉스"],
    "삼성에스디에스": ["삼성SDS"],
    "HPSP": ["에이치피에스피"],
}


# 3. 단독 검색 시 오매칭 위험이 높은 기업명
SHORT_NAMES = {
    "SK", "LG", "KT", "GS", "HD",
    "LS", "NC", "DB", "한화", "현대",
    "삼성", "이수", "두산"
}


# 4. 기업명 검색 패턴 생성
def create_company_patterns(companies):
    patterns = []

    for company in companies:
        name = company["name"].strip()

        aliases = [
            name,
            *COMPANY_ALIASES.get(name, [])
        ]

        valid_names = []

        for alias in aliases:
            alias = alias.strip()

            if not alias or len(alias) < 2:
                continue

            if alias.upper() in SHORT_NAMES:
                continue

            valid_names.append(re.escape(alias))

        if not valid_names:
            continue

        pattern = re.compile(
            r"(?<![A-Za-z0-9가-힣])(?:"
            + "|".join(valid_names)
            + r")(?![A-Za-z0-9가-힣])",
            re.IGNORECASE
        )

        patterns.append({
            "company_id": company["company_id"],
            "name": name,
            "pattern": pattern
        })

    return patterns


# 5. 거래 관계 후보 생성
def create_candidate(
    report,
    company,
    relation_type,
    evidence,
    method,
    filename
):
    return {
        "company_id": report["company_id"],
        "company_name": report["company_name"],
        "related_company_id": company["company_id"],
        "related_company_name": company["name"],
        "relation_type": relation_type,
        "match_method": method,
        "source_provider": report["source_provider"],
        "source_url": report["source_url"],
        "receipt_no": report["receipt_no"],
        "year": report["year"],
        "filename": filename,
        "evidence_text": evidence
    }


# 6. 거래처 표 기반 기업 매칭
def match_trade_tables(report, patterns):
    results = []

    for table in report.get("tables", []):
        rows = table.get("rows", [])

        if not rows:
            continue

        # 거래처 관련 열의 위치 확인
        for header_index, header in enumerate(rows):
            for column_index, cell in enumerate(header):
                title = re.sub(r"\s+", "", cell)

                if re.search(
                    r"매입처|공급업체|공급처|구매처",
                    title
                ):
                    relation_type = "SUPPLIER"

                elif re.search(
                    r"매출처|판매처|고객사|발주처|납품처",
                    title
                ):
                    relation_type = "CUSTOMER"

                else:
                    continue

                # 해당 거래처 열에 있는 기업명 검색
                for row in rows[header_index + 1:]:
                    if column_index >= len(row):
                        continue

                    value = row[column_index]

                    for company in patterns:
                        if company["company_id"] == report["company_id"]:
                            continue

                        if not company["pattern"].search(value):
                            continue

                        evidence = (
                            " | ".join(header)
                            + "\n"
                            + " | ".join(row)
                        )

                        results.append(
                            create_candidate(
                                report,
                                company,
                                relation_type,
                                evidence,
                                "TABLE",
                                table.get("filename")
                            )
                        )

    return results


# 7. 거래 관련 공시 문장 기반 기업 매칭
def match_trade_sentences(report, patterns):
    results = []

    for item in report.get("evidence", []):
        evidence = item["evidence_text"]
        relation_type = item["relation_type"]
        keyword = item["keyword"]

        # 거래처 키워드가 포함된 문장 위주로 검색
        sentences = re.split(
            r"(?<=다\.)\s+|(?<=음\.)\s+",
            evidence
        )

        for sentence in sentences:
            if keyword not in sentence:
                continue

            for company in patterns:
                if company["company_id"] == report["company_id"]:
                    continue

                if not company["pattern"].search(sentence):
                    continue

                results.append(
                    create_candidate(
                        report,
                        company,
                        relation_type,
                        sentence.strip(),
                        "SENTENCE",
                        item.get("filename")
                    )
                )

    return results


# 8. 동일 기업 관계 후보 중복 제거
def remove_trade_duplicates(candidates):
    result = {}

    for item in candidates:
        key = (
            item["company_id"],
            item["related_company_id"],
            item["relation_type"]
        )

        if key not in result:
            result[key] = item
            result[key]["evidence_list"] = []

        evidence = {
            "method": item["match_method"],
            "text": item["evidence_text"],
            "filename": item["filename"]
        }

        if evidence not in result[key]["evidence_list"]:
            result[key]["evidence_list"].append(evidence)

    return list(result.values())


# 9. 전체 거래 기업 매칭 실행
def run():
    if not INPUT_PATH.exists():
        raise FileNotFoundError(
            "사업보고서 수집 파일이 없습니다."
        )

    with open(INPUT_PATH, encoding="utf-8") as file:
        reports = json.load(file)

    connection = connect_db()

    try:
        companies = get_companies(connection)

    finally:
        connection.close()

    patterns = create_company_patterns(companies)

    candidates = []

    print("=" * 60)
    print("기업 거래 관계 자동 매칭 시작")
    print("사업보고서:", len(reports))
    print("DB 등록 기업:", len(companies))
    print("=" * 60)

    for report in reports:
        table_matches = match_trade_tables(
            report,
            patterns
        )

        sentence_matches = match_trade_sentences(
            report,
            patterns
        )

        candidates.extend(table_matches)
        candidates.extend(sentence_matches)

    # 9-1. 중복 관계 제거
    matched = remove_trade_duplicates(candidates)

    # 9-2. 공급사 및 고객사 구분
    suppliers = [
        item for item in matched
        if item["relation_type"] == "SUPPLIER"
    ]

    customers = [
        item for item in matched
        if item["relation_type"] == "CUSTOMER"
    ]

    # 9-3. 거래 관계 후보 출력
    print("\n[공급사 관계 후보]")

    for item in suppliers:
        print(
            item["company_name"],
            "←",
            item["related_company_name"],
            "|",
            item["match_method"]
        )

    print("\n[고객사 관계 후보]")

    for item in customers:
        print(
            item["company_name"],
            "→",
            item["related_company_name"],
            "|",
            item["match_method"]
        )

    # 9-4. 검토용 JSON 저장
    with open(OUTPUT_PATH, "w", encoding="utf-8") as file:
        json.dump(
            matched,
            file,
            ensure_ascii=False,
            indent=2
        )

    # 10. 최종 매칭 결과
    print("\n" + "=" * 60)
    print("기업 거래 관계 매칭 결과")
    print("=" * 60)
    print("전체 매칭 후보:", len(matched))
    print("공급사 후보:", len(suppliers))
    print("고객사 후보:", len(customers))
    print(
        "거래 후보 확보 기업:",
        len({item["company_id"] for item in matched})
    )
    print("저장 경로:", OUTPUT_PATH)


# 11. 프로그램 실행
if __name__ == "__main__":
    run()