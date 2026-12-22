# 국내 기업 사업보고서 기반 공급사 및 고객사 관계 수집

import os
import re
import io
import time
import json
import html
import zipfile
import urllib.parse
import urllib.request

from pathlib import Path

from dart_relations import (
    connect_db,
    request_dart,
    get_source_url,
    DART_BASE_URL,
)

from dart_relations_batch import (
    get_target_companies,
    YEAR,
)


# 1. 거래 관계 공시 검색 기준
TRADE_PATTERNS = {
    "CUSTOMER": [
        r"주요\s*매출처",
        r"주요\s*판매처",
        r"주요\s*거래처별\s*매출",
        r"주요\s*고객사(?:는|로는|로|가)",
        r"주요\s*고객(?:은|으로는)",
        r"주요\s*납품처",
        r"주요\s*수주처",
        r"발주처",
    ],
    "SUPPLIER": [
        r"주요\s*매입처",
        r"주요\s*공급업체",
        r"주요\s*구매처",
        r"주요\s*공급처",
        r"원재료\s*매입처",
        r"공급받고\s*있",
        r"공급을\s*받고\s*있",
        r"매입하고\s*있",
    ]
}


# 2. 사업보고서 접수번호 조회
def get_report_number(corp_code):
    endpoints = [
        "hyslrSttus",
        "otrCprInvstmntSttus"
    ]

    for endpoint in endpoints:
        items = request_dart(
            endpoint,
            corp_code,
            YEAR
        )

        numbers = {
            item.get("rcept_no")
            for item in items
            if re.fullmatch(
                r"\d{14}",
                item.get("rcept_no") or ""
            )
        }

        if numbers:
            return max(numbers)

    return None


# 3. DART 사업보고서 원문 다운로드
def download_report(receipt_no):
    api_key = os.getenv("DART_API_KEY", "").strip()

    if len(api_key) != 40:
        raise ValueError("DART 인증키를 확인해주세요.")

    params = urllib.parse.urlencode({
        "crtfc_key": api_key,
        "rcept_no": receipt_no
    })

    url = f"{DART_BASE_URL}/document.xml?{params}"

    try:
        with urllib.request.urlopen(
            url,
            timeout=60
        ) as response:
            data = response.read()

    except OSError:
        raise RuntimeError("사업보고서 다운로드 실패") from None

    if not zipfile.is_zipfile(io.BytesIO(data)):
        message = data.decode("utf-8", errors="replace")

        if re.search(r"<status>(010|011|012|020)</status>", message):
            raise ValueError("DART 인증키 또는 요청 한도 확인 필요")

        raise RuntimeError("사업보고서 원문 조회 실패")

    documents = []

    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        for filename in archive.namelist():

            if not filename.lower().endswith(".xml"):
                continue

            raw = archive.read(filename)

            try:
                text = raw.decode("utf-8")

            except UnicodeDecodeError:
                text = raw.decode("cp949", errors="replace")

            documents.append({
                "filename": filename,
                "text": text
            })

    return documents


# 4. 공시 XML 텍스트 정리
def clean_text(text):
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text)

    return text.strip()


# 5. 거래 관계 근거 문장 수집
def extract_trade_evidence(document):
    text = clean_text(document)

    results = []
    seen = set()

    for relation_type, patterns in TRADE_PATTERNS.items():

        for pattern in patterns:
            matches = re.finditer(
                pattern,
                text,
                re.IGNORECASE
            )

            for match in matches:
                start = max(0, match.start() - 180)
                end = min(len(text), match.end() + 450)

                evidence = text[start:end].strip()

                key = (
                    relation_type,
                    evidence
                )

                if key in seen:
                    continue

                seen.add(key)

                results.append({
                    "relation_type": relation_type,
                    "keyword": match.group(),
                    "evidence_text": evidence
                })

    return results


# 6. 거래 관계가 포함된 표 추출
def extract_trade_tables(document):
    tables = re.findall(
        r"<TABLE\b[^>]*>.*?</TABLE>",
        document,
        flags=re.IGNORECASE | re.DOTALL
    )

    results = []

    for table in tables:
        table_text = clean_text(table)

        # 거래처 관련 표만 선별
        if not re.search(
            r"매입처|매출처|공급업체|발주처|판매처|구매처|납품처",
            table_text
        ):
            continue

        rows = re.findall(
            r"<TR\b[^>]*>(.*?)</TR>",
            table,
            flags=re.IGNORECASE | re.DOTALL
        )

        extracted_rows = []

        for row in rows:
            cells = re.findall(
                r"<(?:TD|TH|TE)\b[^>]*>(.*?)</(?:TD|TH|TE)>",
                row,
                flags=re.IGNORECASE | re.DOTALL
            )

            values = [
                clean_text(cell)
                for cell in cells
            ]

            if any(values):
                extracted_rows.append(values)

        if extracted_rows:
            results.append(extracted_rows)

    return results


# 7. 기업별 사업보고서 거래 관계 수집
def collect_company_trade(company):
    receipt_no = get_report_number(
        company["dart_corp_code"]
    )

    if not receipt_no:
        return None

    documents = download_report(receipt_no)

    evidence_list = []
    table_list = []

    for document in documents:
        evidence = extract_trade_evidence(
            document["text"]
        )

        tables = extract_trade_tables(
            document["text"]
        )

        for item in evidence:
            item["filename"] = document["filename"]

        evidence_list.extend(evidence)

        for table in tables:
            table_list.append({
                "filename": document["filename"],
                "rows": table
            })

    return {
        "company_id": company["company_id"],
        "company_name": company["name"],
        "dart_corp_code": company["dart_corp_code"],
        "year": YEAR,
        "receipt_no": receipt_no,
        "source_provider": "OpenDART",
        "source_url": get_source_url(receipt_no),
        "evidence": evidence_list,
        "tables": table_list
    }


# 8. 거래 관계 수집 결과 파일 저장
def save_result(results, output_path):
    temporary_path = output_path.with_suffix(".tmp")

    with open(temporary_path, "w", encoding="utf-8") as file:
        json.dump(
            results,
            file,
            ensure_ascii=False,
            indent=2
        )

    temporary_path.replace(output_path)


# 9. 국내 전체 기업 거래 관계 수집
def collect_all_trade_relations():
    connection = connect_db()

    try:
        targets = get_target_companies(connection)

    finally:
        connection.close()

    # 수집 결과는 프로젝트 외부에 임시 저장
    output_dir = Path.home() / "donddok-data"
    output_dir.mkdir(parents=True, exist_ok=True)

    output_path = output_dir / f"dart_trade_{YEAR}.json"

    results = []
    failed = []
    empty = []

    customer_count = 0
    supplier_count = 0
    table_count = 0

    print("=" * 60)
    print("국내 기업 공급사 및 고객사 공시 수집 시작")
    print("수집 대상:", len(targets))
    print("기준 연도:", YEAR)
    print("=" * 60)

    for index, company in enumerate(targets, start=1):
        name = company["name"]

        try:
            result = collect_company_trade(company)

            if result is None:
                empty.append(name)
                print(f"[{index}/{len(targets)}] {name} | 보고서 미확인")
                continue

            customers = sum(
                1 for item in result["evidence"]
                if item["relation_type"] == "CUSTOMER"
            )

            suppliers = sum(
                1 for item in result["evidence"]
                if item["relation_type"] == "SUPPLIER"
            )

            tables = len(result["tables"])

            customer_count += customers
            supplier_count += suppliers
            table_count += tables

            if not customers and not suppliers and not tables:
                empty.append(name)

            results.append(result)

            print(
                f"[{index}/{len(targets)}] "
                f"{name} | "
                f"고객사 근거 {customers}건 | "
                f"공급사 근거 {suppliers}건 | "
                f"거래 표 {tables}건"
            )

            # 수집 중간 결과 저장
            save_result(results, output_path)

        except ValueError:
            raise

        except (RuntimeError, zipfile.BadZipFile) as error:
            failed.append(name)

            print(
                f"[{index}/{len(targets)}] "
                f"{name} 조회 실패: {error}"
            )

            if any(
                word in str(error)
                for word in ("인증키", "사용한도", "요청 제한")
            ):
                raise

        finally:
            time.sleep(0.5)

    # 10. 전체 거래 관계 수집 결과 출력
    print("\n" + "=" * 60)
    print("거래 관계 공시 수집 결과")
    print("=" * 60)

    print("전체 대상 기업:", len(targets))
    print("보고서 수집 성공:", len(results))
    print("조회 실패:", len(failed))
    print("근거 또는 보고서 미확인:", len(empty))
    print("고객사 관련 근거:", customer_count)
    print("공급사 관련 근거:", supplier_count)
    print("거래 관련 표:", table_count)
    print("저장 경로:", output_path)

    if failed:
        print("\n[조회 실패 기업]")
        print(", ".join(failed))

    if empty:
        print("\n[거래 근거 미확인 기업]")
        print(", ".join(empty))


# 11. 전체 거래 관계 수집 실행
if __name__ == "__main__":
    collect_all_trade_relations()