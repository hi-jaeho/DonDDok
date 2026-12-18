-- 돈똑 MySQL 8.0 개발용 종목 시드
-- donddok 스키마의 companies, stocks 테이블과 stocks.name_ko 컬럼이 필요합니다.
-- 동일한 국가·시장·티커는 갱신하고, 이미 등록된 한국어 이름과 회사 연결은 유지합니다.
-- 총 301개 종목: 한국 100개, 미국 101개, 일본 100개.
SET NAMES utf8mb4;
USE donddok;

START TRANSACTION;

-- 회사 이름이 이미 등록되어 있으면 기존 행을 사용합니다.
INSERT INTO companies (name)
SELECT seed.name
FROM (
  SELECT 'APPLE' AS name
  UNION ALL SELECT 'ABBVIE'
  UNION ALL SELECT 'ABBOTT LABORATORIES'
  UNION ALL SELECT 'ACCENTURE PLC CLASS A'
  UNION ALL SELECT 'ADOBE INC'
  UNION ALL SELECT 'APPLIED MATERIAL'
  UNION ALL SELECT 'ADVANCED MICRO DEVICES'
  UNION ALL SELECT 'AMGEN INC'
  UNION ALL SELECT 'AMERICAN TOWER REIT'
  UNION ALL SELECT 'AMAZON.COM INC'
  UNION ALL SELECT 'ARISTA NETWORKS'
  UNION ALL SELECT 'BROADCOM INC'
  UNION ALL SELECT 'AMERICAN EXPRESS'
  UNION ALL SELECT 'BOEING'
  UNION ALL SELECT 'BANK OF AMERICA'
  UNION ALL SELECT 'BOOKING HOLDINGS'
  UNION ALL SELECT 'BLACKROCK'
  UNION ALL SELECT 'BRISTOL MYERS SQUIBB'
  UNION ALL SELECT 'BANK OF NEW YORK MELLON CORP'
  UNION ALL SELECT 'BERKSHIRE HATHAWAY INC CLASS B'
  UNION ALL SELECT 'CITIGROUP'
  UNION ALL SELECT 'CATERPILLAR INC'
  UNION ALL SELECT 'COMCAST CLASS A'
  UNION ALL SELECT 'CAPITAL ONE FINANCIAL CORP'
  UNION ALL SELECT 'CONOCOPHILLIPS'
  UNION ALL SELECT 'COSTCO WHOLESALE CORP'
  UNION ALL SELECT 'SALESFORCE'
  UNION ALL SELECT 'CISCO SYSTEMS INC'
  UNION ALL SELECT 'CVS HEALTH'
  UNION ALL SELECT 'CHEVRON'
  UNION ALL SELECT 'DEERE'
  UNION ALL SELECT 'DELL TECHNOLOGIES INC CLASS C'
  UNION ALL SELECT 'DANAHER'
  UNION ALL SELECT 'WALT DISNEY'
  UNION ALL SELECT 'DUKE ENERGY CORP'
  UNION ALL SELECT 'EMERSON ELECTRIC'
  UNION ALL SELECT 'FEDEX CORP'
  UNION ALL SELECT 'GENERAL DYNAMICS CORP'
  UNION ALL SELECT 'GE AEROSPACE'
  UNION ALL SELECT 'GE VERNOVA'
  UNION ALL SELECT 'GILEAD SCIENCES'
  UNION ALL SELECT 'GENERAL MOTORS'
  UNION ALL SELECT 'ALPHABET'
  UNION ALL SELECT 'GOLDMAN SACHS GROUP'
  UNION ALL SELECT 'HOME DEPOT'
  UNION ALL SELECT 'INTERNATIONAL BUSINESS MACHINES CO'
  UNION ALL SELECT 'INTEL CORPORATION'
  UNION ALL SELECT 'INTUIT'
  UNION ALL SELECT 'INTUITIVE SURGICAL'
  UNION ALL SELECT 'JOHNSON & JOHNSON'
  UNION ALL SELECT 'JPMORGAN CHASE & CO'
  UNION ALL SELECT 'COCA-COLA'
  UNION ALL SELECT 'LINDE PLC'
  UNION ALL SELECT 'ELI LILLY'
  UNION ALL SELECT 'LOCKHEED MARTIN'
  UNION ALL SELECT 'LOWES COMPANIES INC'
  UNION ALL SELECT 'LAM RESEARCH'
  UNION ALL SELECT 'MASTERCARD CLASS A'
  UNION ALL SELECT 'MCDONALDS CORP'
  UNION ALL SELECT 'MONDELEZ INTERNATIONAL CLASS A'
  UNION ALL SELECT 'MEDTRONIC PLC'
  UNION ALL SELECT 'META PLATFORMS CLASS A'
  UNION ALL SELECT '3M'
  UNION ALL SELECT 'ALTRIA GROUP'
  UNION ALL SELECT 'MERCK & CO'
  UNION ALL SELECT 'MORGAN STANLEY'
  UNION ALL SELECT 'MICROSOFT'
  UNION ALL SELECT 'MICRON TECHNOLOGY'
  UNION ALL SELECT 'NEXTERA ENERGY'
  UNION ALL SELECT 'NETFLIX'
  UNION ALL SELECT 'SERVICENOW'
  UNION ALL SELECT 'NVIDIA'
  UNION ALL SELECT 'ORACLE'
  UNION ALL SELECT 'PALO ALTO NETWORKS'
  UNION ALL SELECT 'PEPSICO'
  UNION ALL SELECT 'PFIZER'
  UNION ALL SELECT 'PROCTER & GAMBLE'
  UNION ALL SELECT 'PALANTIR TECHNOLOGIES CLASS A'
  UNION ALL SELECT 'PHILIP MORRIS INTERNATIONAL'
  UNION ALL SELECT 'QUALCOMM'
  UNION ALL SELECT 'RTX'
  UNION ALL SELECT 'STARBUCKS'
  UNION ALL SELECT 'CHARLES SCHWAB'
  UNION ALL SELECT 'SANDISK'
  UNION ALL SELECT 'SOUTHERN'
  UNION ALL SELECT 'AT&T'
  UNION ALL SELECT 'THERMO FISHER SCIENTIFIC'
  UNION ALL SELECT 'T MOBILE US INC'
  UNION ALL SELECT 'TESLA INC'
  UNION ALL SELECT 'TEXAS INSTRUMENT'
  UNION ALL SELECT 'UBER TECHNOLOGIES'
  UNION ALL SELECT 'UNITEDHEALTH GROUP'
  UNION ALL SELECT 'UNION PACIFIC'
  UNION ALL SELECT 'UNITED PARCEL SERVICE INC CLASS B'
  UNION ALL SELECT 'US BANCORP'
  UNION ALL SELECT 'VISA CLASS A'
  UNION ALL SELECT 'VERIZON COMMUNICATIONS INC'
  UNION ALL SELECT 'WELLS FARGO'
  UNION ALL SELECT 'WALMART'
  UNION ALL SELECT 'EXXONMOBIL HOLDINGS CORP'
  UNION ALL SELECT '유한양행'
  UNION ALL SELECT '두산'
  UNION ALL SELECT '기아'
  UNION ALL SELECT 'SK하이닉스'
  UNION ALL SELECT '현대건설'
  UNION ALL SELECT '삼성화재'
  UNION ALL SELECT '삼양식품'
  UNION ALL SELECT '대한항공'
  UNION ALL SELECT 'LG'
  UNION ALL SELECT '포스코퓨처엠'
  UNION ALL SELECT '현대제철'
  UNION ALL SELECT '현대차'
  UNION ALL SELECT 'POSCO홀딩스'
  UNION ALL SELECT 'DB손해보험'
  UNION ALL SELECT '삼성전자'
  UNION ALL SELECT 'NH투자증권'
  UNION ALL SELECT 'LS'
  UNION ALL SELECT '삼성SDI'
  UNION ALL SELECT '미래에셋증권'
  UNION ALL SELECT '이수페타시스'
  UNION ALL SELECT '삼성전기'
  UNION ALL SELECT 'HD한국조선해양'
  UNION ALL SELECT '한화솔루션'
  UNION ALL SELECT 'LS ELECTRIC'
  UNION ALL SELECT '고려아연'
  UNION ALL SELECT '삼성중공업'
  UNION ALL SELECT 'S-Oil'
  UNION ALL SELECT 'LG이노텍'
  UNION ALL SELECT 'HMM'
  UNION ALL SELECT 'SKC'
  UNION ALL SELECT '현대모비스'
  UNION ALL SELECT '한화에어로스페이스'
  UNION ALL SELECT '삼성에피스홀딩스'
  UNION ALL SELECT '한국전력'
  UNION ALL SELECT '삼성증권'
  UNION ALL SELECT 'SK텔레콤'
  UNION ALL SELECT '삼성에스디에스'
  UNION ALL SELECT '코웨이'
  UNION ALL SELECT '포스코DX'
  UNION ALL SELECT '기업은행'
  UNION ALL SELECT '삼성E&A'
  UNION ALL SELECT '삼성물산'
  UNION ALL SELECT '삼성카드'
  UNION ALL SELECT 'KT'
  UNION ALL SELECT 'LG유플러스'
  UNION ALL SELECT '삼성생명'
  UNION ALL SELECT 'KT&G'
  UNION ALL SELECT '두산에너빌리티'
  UNION ALL SELECT 'LG디스플레이'
  UNION ALL SELECT 'SK'
  UNION ALL SELECT '강원랜드'
  UNION ALL SELECT 'NAVER'
  UNION ALL SELECT '카카오'
  UNION ALL SELECT '한국가스공사'
  UNION ALL SELECT 'NC'
  UNION ALL SELECT '키움증권'
  UNION ALL SELECT '한화오션'
  UNION ALL SELECT '한미반도체'
  UNION ALL SELECT '대우건설'
  UNION ALL SELECT '포스코인터내셔널'
  UNION ALL SELECT '한국항공우주'
  UNION ALL SELECT 'LG생활건강'
  UNION ALL SELECT 'LG화학'
  UNION ALL SELECT '신한지주'
  UNION ALL SELECT '현대로템'
  UNION ALL SELECT 'LG전자'
  UNION ALL SELECT '셀트리온'
  UNION ALL SELECT '한국금융지주'
  UNION ALL SELECT 'GS'
  UNION ALL SELECT 'LIG디펜스앤에어로스페이스'
  UNION ALL SELECT '현대글로비스'
  UNION ALL SELECT '하나금융지주'
  UNION ALL SELECT '아모레퍼시픽'
  UNION ALL SELECT 'SK이노베이션'
  UNION ALL SELECT 'KB금융'
  UNION ALL SELECT '한미약품'
  UNION ALL SELECT '메리츠금융지주'
  UNION ALL SELECT '한국타이어앤테크놀로지'
  UNION ALL SELECT '한진칼'
  UNION ALL SELECT '삼성바이오로직스'
  UNION ALL SELECT '두산밥캣'
  UNION ALL SELECT '넷마블'
  UNION ALL SELECT '크래프톤'
  UNION ALL SELECT 'HD현대'
  UNION ALL SELECT 'HD현대일렉트릭'
  UNION ALL SELECT '오리온'
  UNION ALL SELECT '한화시스템'
  UNION ALL SELECT '에이피알'
  UNION ALL SELECT '효성중공업'
  UNION ALL SELECT '현대오토에버'
  UNION ALL SELECT '우리금융지주'
  UNION ALL SELECT '카카오뱅크'
  UNION ALL SELECT 'SK바이오팜'
  UNION ALL SELECT 'HD현대중공업'
  UNION ALL SELECT '하이브'
  UNION ALL SELECT 'LG에너지솔루션'
  UNION ALL SELECT '카카오페이'
  UNION ALL SELECT 'SK스퀘어'
  UNION ALL SELECT 'HD현대마린솔루션'
  UNION ALL SELECT '두산로보틱스'
  UNION ALL SELECT '日本たばこ産業'
  UNION ALL SELECT '信越化学工業'
  UNION ALL SELECT '武田薬品工業'
  UNION ALL SELECT 'フジクラ'
  UNION ALL SELECT 'リクルートホールディングス'
  UNION ALL SELECT '日立製作所'
  UNION ALL SELECT '三菱電機'
  UNION ALL SELECT 'パナソニック　ホールディングス'
  UNION ALL SELECT 'ソニーグループ'
  UNION ALL SELECT 'アドバンテスト'
  UNION ALL SELECT 'キーエンス'
  UNION ALL SELECT '村田製作所'
  UNION ALL SELECT '三菱重工業'
  UNION ALL SELECT 'トヨタ自動車'
  UNION ALL SELECT 'ＨＯＹＡ'
  UNION ALL SELECT '任天堂'
  UNION ALL SELECT '伊藤忠商事'
  UNION ALL SELECT '三井物産'
  UNION ALL SELECT '東京エレクトロン'
  UNION ALL SELECT '住友商事'
  UNION ALL SELECT '三菱商事'
  UNION ALL SELECT '三菱ＵＦＪフィナンシャル・グループ'
  UNION ALL SELECT '三井住友フィナンシャルグループ'
  UNION ALL SELECT 'みずほフィナンシャルグループ'
  UNION ALL SELECT '東京海上ホールディングス'
  UNION ALL SELECT 'ＮＴＴ'
  UNION ALL SELECT 'ＫＤＤＩ'
  UNION ALL SELECT 'ソフトバンク'
  UNION ALL SELECT 'ファーストリテイリング'
  UNION ALL SELECT 'ソフトバンクグループ'
  UNION ALL SELECT 'ＩＮＰＥＸ'
  UNION ALL SELECT '大和ハウス工業'
  UNION ALL SELECT '積水ハウス'
  UNION ALL SELECT 'アサヒグループホールディングス'
  UNION ALL SELECT 'キリンホールディングス'
  UNION ALL SELECT '味の素'
  UNION ALL SELECT 'キオクシアホールディングス'
  UNION ALL SELECT 'セブン＆アイ・ホールディングス'
  UNION ALL SELECT '旭化成'
  UNION ALL SELECT 'レゾナック・ホールディングス'
  UNION ALL SELECT 'イビデン'
  UNION ALL SELECT '三菱ケミカルグループ'
  UNION ALL SELECT '野村総合研究所'
  UNION ALL SELECT '花王'
  UNION ALL SELECT 'アステラス製薬'
  UNION ALL SELECT '塩野義製薬'
  UNION ALL SELECT '中外製薬'
  UNION ALL SELECT 'テルモ'
  UNION ALL SELECT '第一三共'
  UNION ALL SELECT '大塚ホールディングス'
  UNION ALL SELECT 'オリエンタルランド'
  UNION ALL SELECT '富士フイルムホールディングス'
  UNION ALL SELECT 'ＪＸ金属'
  UNION ALL SELECT 'ＥＮＥＯＳホールディングス'
  UNION ALL SELECT 'ブリヂストン'
  UNION ALL SELECT '日本製鉄'
  UNION ALL SELECT '住友電気工業'
  UNION ALL SELECT 'ディスコ'
  UNION ALL SELECT '日本郵政'
  UNION ALL SELECT 'ＳＭＣ'
  UNION ALL SELECT '小松製作所'
  UNION ALL SELECT 'クボタ'
  UNION ALL SELECT 'ダイキン工業'
  UNION ALL SELECT '日本電気'
  UNION ALL SELECT '富士通'
  UNION ALL SELECT 'ルネサスエレクトロニクス'
  UNION ALL SELECT 'ＴＤＫ'
  UNION ALL SELECT 'デンソー'
  UNION ALL SELECT 'レーザーテック'
  UNION ALL SELECT 'ファナック'
  UNION ALL SELECT '京セラ'
  UNION ALL SELECT 'ＩＨＩ'
  UNION ALL SELECT 'ゆうちょ銀行'
  UNION ALL SELECT '本田技研工業'
  UNION ALL SELECT 'スズキ'
  UNION ALL SELECT 'シマノ'
  UNION ALL SELECT 'オリンパス'
  UNION ALL SELECT 'キヤノン'
  UNION ALL SELECT 'バンダイナムコホールディングス'
  UNION ALL SELECT 'アシックス'
  UNION ALL SELECT '丸紅'
  UNION ALL SELECT '豊田通商'
  UNION ALL SELECT 'イオン'
  UNION ALL SELECT 'りそなホールディングス'
  UNION ALL SELECT '三井住友トラストグループ'
  UNION ALL SELECT 'オリックス'
  UNION ALL SELECT '野村ホールディングス'
  UNION ALL SELECT 'ＳＯＭＰＯホールディングス'
  UNION ALL SELECT '日本取引所グループ'
  UNION ALL SELECT 'ＭＳ＆ＡＤインシュアランスグループホールディングス'
  UNION ALL SELECT '第一ライフグループ'
  UNION ALL SELECT '三井不動産'
  UNION ALL SELECT '三菱地所'
  UNION ALL SELECT '住友不動産'
  UNION ALL SELECT '東日本旅客鉄道'
  UNION ALL SELECT '東海旅客鉄道'
  UNION ALL SELECT '日本郵船'
  UNION ALL SELECT '商船三井'
  UNION ALL SELECT 'ＡＮＡホールディングス'
  UNION ALL SELECT 'セコム'
) AS seed
WHERE NOT EXISTS (
  SELECT 1 FROM companies WHERE companies.name = seed.name
);

-- 같은 이름의 회사가 여러 개면 새 회사 연결은 비워 둡니다.
INSERT INTO stocks (company_id, ticker, name, country, market, sector, currency, name_ko)
VALUES
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'APPLE'), 'AAPL', 'APPLE', 'US', 'NASDAQ', '정보기술', 'USD', '애플'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ABBVIE'), 'ABBV', 'ABBVIE', 'US', 'NYSE', '헬스케어', 'USD', '애브비'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ABBOTT LABORATORIES'), 'ABT', 'ABBOTT LABORATORIES', 'US', 'NYSE', '헬스케어', 'USD', '애보트 래버러토리스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ACCENTURE PLC CLASS A'), 'ACN', 'ACCENTURE PLC CLASS A', 'US', 'NYSE', '정보기술', 'USD', '액센츄어 A'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ADOBE INC'), 'ADBE', 'ADOBE INC', 'US', 'NASDAQ', '정보기술', 'USD', '어도비'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'APPLIED MATERIAL'), 'AMAT', 'APPLIED MATERIAL', 'US', 'NASDAQ', '정보기술', 'USD', '어플라이드 머티어리얼즈'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ADVANCED MICRO DEVICES'), 'AMD', 'ADVANCED MICRO DEVICES', 'US', 'NASDAQ', '정보기술', 'USD', 'AMD'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'AMGEN INC'), 'AMGN', 'AMGEN INC', 'US', 'NASDAQ', '헬스케어', 'USD', '암젠'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'AMERICAN TOWER REIT'), 'AMT', 'AMERICAN TOWER REIT', 'US', 'NYSE', '부동산', 'USD', '아메리칸 타워'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'AMAZON.COM INC'), 'AMZN', 'AMAZON.COM INC', 'US', 'NASDAQ', '경기소비재', 'USD', '아마존'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ARISTA NETWORKS'), 'ANET', 'ARISTA NETWORKS', 'US', 'NYSE', '정보기술', 'USD', '아리스타 네트웍스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'BROADCOM INC'), 'AVGO', 'BROADCOM INC', 'US', 'NASDAQ', '정보기술', 'USD', '브로드컴'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'AMERICAN EXPRESS'), 'AXP', 'AMERICAN EXPRESS', 'US', 'NYSE', '금융', 'USD', '아메리칸 익스프레스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'BOEING'), 'BA', 'BOEING', 'US', 'NYSE', '산업재', 'USD', '보잉'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'BANK OF AMERICA'), 'BAC', 'BANK OF AMERICA', 'US', 'NYSE', '금융', 'USD', '뱅크 오브 아메리카'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'BOOKING HOLDINGS'), 'BKNG', 'BOOKING HOLDINGS', 'US', 'NASDAQ', '경기소비재', 'USD', '부킹 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'BLACKROCK'), 'BLK', 'BLACKROCK', 'US', 'NYSE', '금융', 'USD', '블랙록'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'BRISTOL MYERS SQUIBB'), 'BMY', 'BRISTOL MYERS SQUIBB', 'US', 'NYSE', '헬스케어', 'USD', '브리스톨 마이어스 스퀴브'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'BANK OF NEW YORK MELLON CORP'), 'BNY', 'BANK OF NEW YORK MELLON CORP', 'US', 'NYSE', '금융', 'USD', '뱅크 오브 뉴욕 멜론'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'BERKSHIRE HATHAWAY INC CLASS B'), 'BRK.B', 'BERKSHIRE HATHAWAY INC CLASS B', 'US', 'NYSE', '금융', 'USD', '버크셔 해서웨이 B'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'CITIGROUP'), 'C', 'CITIGROUP', 'US', 'NYSE', '금융', 'USD', '씨티그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'CATERPILLAR INC'), 'CAT', 'CATERPILLAR INC', 'US', 'NYSE', '산업재', 'USD', '캐터필러'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'COMCAST CLASS A'), 'CMCSA', 'COMCAST CLASS A', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', '컴캐스트 A'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'CAPITAL ONE FINANCIAL CORP'), 'COF', 'CAPITAL ONE FINANCIAL CORP', 'US', 'NYSE', '금융', 'USD', '캐피털 원 파이낸셜'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'CONOCOPHILLIPS'), 'COP', 'CONOCOPHILLIPS', 'US', 'NYSE', '에너지', 'USD', '코노코필립스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'COSTCO WHOLESALE CORP'), 'COST', 'COSTCO WHOLESALE CORP', 'US', 'NASDAQ', '필수소비재', 'USD', '코스트코'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SALESFORCE'), 'CRM', 'SALESFORCE', 'US', 'NYSE', '정보기술', 'USD', '세일즈포스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'CISCO SYSTEMS INC'), 'CSCO', 'CISCO SYSTEMS INC', 'US', 'NASDAQ', '정보기술', 'USD', '시스코 시스템즈'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'CVS HEALTH'), 'CVS', 'CVS HEALTH', 'US', 'NYSE', '헬스케어', 'USD', 'CVS 헬스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'CHEVRON'), 'CVX', 'CHEVRON', 'US', 'NYSE', '에너지', 'USD', '셰브론'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'DEERE'), 'DE', 'DEERE', 'US', 'NYSE', '산업재', 'USD', '디어'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'DELL TECHNOLOGIES INC CLASS C'), 'DELL', 'DELL TECHNOLOGIES INC CLASS C', 'US', 'NYSE', '정보기술', 'USD', '델 테크놀로지스 C'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'DANAHER'), 'DHR', 'DANAHER', 'US', 'NYSE', '헬스케어', 'USD', '다나허'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'WALT DISNEY'), 'DIS', 'WALT DISNEY', 'US', 'NYSE', '커뮤니케이션 서비스', 'USD', '월트 디즈니'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'DUKE ENERGY CORP'), 'DUK', 'DUKE ENERGY CORP', 'US', 'NYSE', '유틸리티', 'USD', '듀크 에너지'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'EMERSON ELECTRIC'), 'EMR', 'EMERSON ELECTRIC', 'US', 'NYSE', '산업재', 'USD', '에머슨 일렉트릭'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'FEDEX CORP'), 'FDX', 'FEDEX CORP', 'US', 'NYSE', '산업재', 'USD', '페덱스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'GENERAL DYNAMICS CORP'), 'GD', 'GENERAL DYNAMICS CORP', 'US', 'NYSE', '산업재', 'USD', '제너럴 다이내믹스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'GE AEROSPACE'), 'GE', 'GE AEROSPACE', 'US', 'NYSE', '산업재', 'USD', 'GE 에어로스페이스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'GE VERNOVA'), 'GEV', 'GE VERNOVA', 'US', 'NYSE', '산업재', 'USD', 'GE 버노바'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'GILEAD SCIENCES'), 'GILD', 'GILEAD SCIENCES', 'US', 'NASDAQ', '헬스케어', 'USD', '길리어드 사이언시스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'GENERAL MOTORS'), 'GM', 'GENERAL MOTORS', 'US', 'NASDAQ', '경기소비재', 'USD', '제너럴 모터스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ALPHABET'), 'GOOG', 'ALPHABET CLASS C', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', '알파벳 C'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ALPHABET'), 'GOOGL', 'ALPHABET CLASS A', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', '알파벳 A'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'GOLDMAN SACHS GROUP'), 'GS', 'GOLDMAN SACHS GROUP', 'US', 'NYSE', '금융', 'USD', '골드만삭스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'HOME DEPOT'), 'HD', 'HOME DEPOT', 'US', 'NYSE', '경기소비재', 'USD', '홈디포'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'INTERNATIONAL BUSINESS MACHINES CO'), 'IBM', 'INTERNATIONAL BUSINESS MACHINES CO', 'US', 'NYSE', '정보기술', 'USD', 'IBM'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'INTEL CORPORATION'), 'INTC', 'INTEL CORPORATION', 'US', 'NASDAQ', '정보기술', 'USD', '인텔'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'INTUIT'), 'INTU', 'INTUIT', 'US', 'NASDAQ', '정보기술', 'USD', '인튜이트'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'INTUITIVE SURGICAL'), 'ISRG', 'INTUITIVE SURGICAL', 'US', 'NASDAQ', '헬스케어', 'USD', '인튜이티브 서지컬'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'JOHNSON & JOHNSON'), 'JNJ', 'JOHNSON & JOHNSON', 'US', 'NYSE', '헬스케어', 'USD', '존슨앤드존슨'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'JPMORGAN CHASE & CO'), 'JPM', 'JPMORGAN CHASE & CO', 'US', 'NYSE', '금융', 'USD', 'JP모건 체이스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'COCA-COLA'), 'KO', 'COCA-COLA', 'US', 'NYSE', '필수소비재', 'USD', '코카콜라'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LINDE PLC'), 'LIN', 'LINDE PLC', 'US', 'NASDAQ', '소재', 'USD', '린데'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ELI LILLY'), 'LLY', 'ELI LILLY', 'US', 'NYSE', '헬스케어', 'USD', '일라이 릴리'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LOCKHEED MARTIN'), 'LMT', 'LOCKHEED MARTIN', 'US', 'NYSE', '산업재', 'USD', '록히드 마틴'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LOWES COMPANIES INC'), 'LOW', 'LOWES COMPANIES INC', 'US', 'NYSE', '경기소비재', 'USD', '로우스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LAM RESEARCH'), 'LRCX', 'LAM RESEARCH', 'US', 'NASDAQ', '정보기술', 'USD', '램 리서치'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'MASTERCARD CLASS A'), 'MA', 'MASTERCARD CLASS A', 'US', 'NYSE', '금융', 'USD', '마스터카드 A'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'MCDONALDS CORP'), 'MCD', 'MCDONALDS CORP', 'US', 'NYSE', '경기소비재', 'USD', '맥도날드'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'MONDELEZ INTERNATIONAL CLASS A'), 'MDLZ', 'MONDELEZ INTERNATIONAL CLASS A', 'US', 'NASDAQ', '필수소비재', 'USD', '몬델리즈 인터내셔널 A'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'MEDTRONIC PLC'), 'MDT', 'MEDTRONIC PLC', 'US', 'NYSE', '헬스케어', 'USD', '메드트로닉'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'META PLATFORMS CLASS A'), 'META', 'META PLATFORMS CLASS A', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', '메타 플랫폼스 A'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '3M'), 'MMM', '3M', 'US', 'NYSE', '산업재', 'USD', '쓰리엠'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ALTRIA GROUP'), 'MO', 'ALTRIA GROUP', 'US', 'NYSE', '필수소비재', 'USD', '알트리아 그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'MERCK & CO'), 'MRK', 'MERCK & CO', 'US', 'NYSE', '헬스케어', 'USD', '머크'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'MORGAN STANLEY'), 'MS', 'MORGAN STANLEY', 'US', 'NYSE', '금융', 'USD', '모건 스탠리'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'MICROSOFT'), 'MSFT', 'MICROSOFT', 'US', 'NASDAQ', '정보기술', 'USD', '마이크로소프트'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'MICRON TECHNOLOGY'), 'MU', 'MICRON TECHNOLOGY', 'US', 'NASDAQ', '정보기술', 'USD', '마이크론 테크놀로지'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'NEXTERA ENERGY'), 'NEE', 'NEXTERA ENERGY', 'US', 'NYSE', '유틸리티', 'USD', '넥스트에라 에너지'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'NETFLIX'), 'NFLX', 'NETFLIX', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', '넷플릭스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SERVICENOW'), 'NOW', 'SERVICENOW', 'US', 'NYSE', '정보기술', 'USD', '서비스나우'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'NVIDIA'), 'NVDA', 'NVIDIA', 'US', 'NASDAQ', '정보기술', 'USD', '엔비디아'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ORACLE'), 'ORCL', 'ORACLE', 'US', 'NYSE', '정보기술', 'USD', '오라클'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'PALO ALTO NETWORKS'), 'PANW', 'PALO ALTO NETWORKS', 'US', 'NASDAQ', '정보기술', 'USD', '팔로알토 네트웍스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'PEPSICO'), 'PEP', 'PEPSICO', 'US', 'NASDAQ', '필수소비재', 'USD', '펩시코'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'PFIZER'), 'PFE', 'PFIZER', 'US', 'NYSE', '헬스케어', 'USD', '화이자'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'PROCTER & GAMBLE'), 'PG', 'PROCTER & GAMBLE', 'US', 'NYSE', '필수소비재', 'USD', '프록터 앤드 갬블'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'PALANTIR TECHNOLOGIES CLASS A'), 'PLTR', 'PALANTIR TECHNOLOGIES CLASS A', 'US', 'NASDAQ', '정보기술', 'USD', '팔란티어 테크놀로지스 A'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'PHILIP MORRIS INTERNATIONAL'), 'PM', 'PHILIP MORRIS INTERNATIONAL', 'US', 'NYSE', '필수소비재', 'USD', '필립 모리스 인터내셔널'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'QUALCOMM'), 'QCOM', 'QUALCOMM', 'US', 'NASDAQ', '정보기술', 'USD', '퀄컴'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'RTX'), 'RTX', 'RTX', 'US', 'NYSE', '산업재', 'USD', 'RTX'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'STARBUCKS'), 'SBUX', 'STARBUCKS', 'US', 'NASDAQ', '경기소비재', 'USD', '스타벅스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'CHARLES SCHWAB'), 'SCHW', 'CHARLES SCHWAB', 'US', 'NYSE', '금융', 'USD', '찰스 슈왑'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SANDISK'), 'SNDK', 'SANDISK', 'US', 'NASDAQ', '정보기술', 'USD', '샌디스크'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SOUTHERN'), 'SO', 'SOUTHERN', 'US', 'NYSE', '유틸리티', 'USD', '서던 컴퍼니'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'AT&T'), 'T', 'AT&T', 'US', 'NYSE', '커뮤니케이션 서비스', 'USD', 'AT&T'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'THERMO FISHER SCIENTIFIC'), 'TMO', 'THERMO FISHER SCIENTIFIC', 'US', 'NYSE', '헬스케어', 'USD', '써모 피셔 사이언티픽'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'T MOBILE US INC'), 'TMUS', 'T MOBILE US INC', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', 'T모바일 US'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'TESLA INC'), 'TSLA', 'TESLA INC', 'US', 'NASDAQ', '경기소비재', 'USD', '테슬라'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'TEXAS INSTRUMENT'), 'TXN', 'TEXAS INSTRUMENT', 'US', 'NASDAQ', '정보기술', 'USD', '텍사스 인스트루먼트'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'UBER TECHNOLOGIES'), 'UBER', 'UBER TECHNOLOGIES', 'US', 'NYSE', '산업재', 'USD', '우버 테크놀로지스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'UNITEDHEALTH GROUP'), 'UNH', 'UNITEDHEALTH GROUP', 'US', 'NYSE', '헬스케어', 'USD', '유나이티드헬스 그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'UNION PACIFIC'), 'UNP', 'UNION PACIFIC', 'US', 'NYSE', '산업재', 'USD', '유니언 퍼시픽'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'UNITED PARCEL SERVICE INC CLASS B'), 'UPS', 'UNITED PARCEL SERVICE INC CLASS B', 'US', 'NYSE', '산업재', 'USD', '유나이티드 파셀 서비스 B'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'US BANCORP'), 'USB', 'US BANCORP', 'US', 'NYSE', '금융', 'USD', 'US 뱅코프'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'VISA CLASS A'), 'V', 'VISA CLASS A', 'US', 'NYSE', '금융', 'USD', '비자 A'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'VERIZON COMMUNICATIONS INC'), 'VZ', 'VERIZON COMMUNICATIONS INC', 'US', 'NYSE', '커뮤니케이션 서비스', 'USD', '버라이즌 커뮤니케이션스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'WELLS FARGO'), 'WFC', 'WELLS FARGO', 'US', 'NYSE', '금융', 'USD', '웰스파고'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'WALMART'), 'WMT', 'WALMART', 'US', 'NASDAQ', '필수소비재', 'USD', '월마트'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'EXXONMOBIL HOLDINGS CORP'), 'XOM', 'EXXONMOBIL HOLDINGS CORP', 'US', 'NYSE', '에너지', 'USD', '엑슨모빌'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '유한양행'), '000100', '유한양행', 'KR', 'KRX', '제조업', 'KRW', '유한양행'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '두산'), '000150', '두산', 'KR', 'KRX', '제조업', 'KRW', '두산'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '기아'), '000270', '기아', 'KR', 'KRX', '제조업', 'KRW', '기아'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SK하이닉스'), '000660', 'SK하이닉스', 'KR', 'KRX', '제조업', 'KRW', 'SK하이닉스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '현대건설'), '000720', '현대건설', 'KR', 'KRX', '건설업', 'KRW', '현대건설'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성화재'), '000810', '삼성화재', 'KR', 'KRX', '금융업', 'KRW', '삼성화재'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼양식품'), '003230', '삼양식품', 'KR', 'KRX', '제조업', 'KRW', '삼양식품'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '대한항공'), '003490', '대한항공', 'KR', 'KRX', '운수창고업', 'KRW', '대한항공'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LG'), '003550', 'LG', 'KR', 'KRX', '금융업', 'KRW', 'LG'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '포스코퓨처엠'), '003670', '포스코퓨처엠', 'KR', 'KRX', '제조업', 'KRW', '포스코퓨처엠'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '현대제철'), '004020', '현대제철', 'KR', 'KRX', '제조업', 'KRW', '현대제철'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '현대차'), '005380', '현대차', 'KR', 'KRX', '제조업', 'KRW', '현대차'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'POSCO홀딩스'), '005490', 'POSCO홀딩스', 'KR', 'KRX', '제조업', 'KRW', 'POSCO홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'DB손해보험'), '005830', 'DB손해보험', 'KR', 'KRX', '금융업', 'KRW', 'DB손해보험'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성전자'), '005930', '삼성전자', 'KR', 'KRX', '제조업', 'KRW', '삼성전자'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'NH투자증권'), '005940', 'NH투자증권', 'KR', 'KRX', '금융업', 'KRW', 'NH투자증권'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LS'), '006260', 'LS', 'KR', 'KRX', '금융업', 'KRW', 'LS'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성SDI'), '006400', '삼성SDI', 'KR', 'KRX', '제조업', 'KRW', '삼성SDI'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '미래에셋증권'), '006800', '미래에셋증권', 'KR', 'KRX', '금융업', 'KRW', '미래에셋증권'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '이수페타시스'), '007660', '이수페타시스', 'KR', 'KRX', '제조업', 'KRW', '이수페타시스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성전기'), '009150', '삼성전기', 'KR', 'KRX', '제조업', 'KRW', '삼성전기'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'HD한국조선해양'), '009540', 'HD한국조선해양', 'KR', 'KRX', '금융업', 'KRW', 'HD한국조선해양'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한화솔루션'), '009830', '한화솔루션', 'KR', 'KRX', '제조업', 'KRW', '한화솔루션'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LS ELECTRIC'), '010120', 'LS ELECTRIC', 'KR', 'KRX', '제조업', 'KRW', 'LS ELECTRIC'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '고려아연'), '010130', '고려아연', 'KR', 'KRX', '제조업', 'KRW', '고려아연'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성중공업'), '010140', '삼성중공업', 'KR', 'KRX', '제조업', 'KRW', '삼성중공업'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'S-Oil'), '010950', 'S-Oil', 'KR', 'KRX', '제조업', 'KRW', 'S-Oil'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LG이노텍'), '011070', 'LG이노텍', 'KR', 'KRX', '제조업', 'KRW', 'LG이노텍'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'HMM'), '011200', 'HMM', 'KR', 'KRX', '운수창고업', 'KRW', 'HMM'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SKC'), '011790', 'SKC', 'KR', 'KRX', '제조업', 'KRW', 'SKC'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '현대모비스'), '012330', '현대모비스', 'KR', 'KRX', '제조업', 'KRW', '현대모비스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한화에어로스페이스'), '012450', '한화에어로스페이스', 'KR', 'KRX', '제조업', 'KRW', '한화에어로스페이스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성에피스홀딩스'), '0126Z0', '삼성에피스홀딩스', 'KR', 'KRX', '금융업', 'KRW', '삼성에피스홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한국전력'), '015760', '한국전력', 'KR', 'KRX', '전기·가스업', 'KRW', '한국전력'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성증권'), '016360', '삼성증권', 'KR', 'KRX', '금융업', 'KRW', '삼성증권'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SK텔레콤'), '017670', 'SK텔레콤', 'KR', 'KRX', '통신업', 'KRW', 'SK텔레콤'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성에스디에스'), '018260', '삼성에스디에스', 'KR', 'KRX', 'IT 서비스', 'KRW', '삼성에스디에스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '코웨이'), '021240', '코웨이', 'KR', 'KRX', '서비스업', 'KRW', '코웨이'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '포스코DX'), '022100', '포스코DX', 'KR', 'KRX', '서비스업', 'KRW', '포스코DX'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '기업은행'), '024110', '기업은행', 'KR', 'KRX', '금융업', 'KRW', '기업은행'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성E&A'), '028050', '삼성E&A', 'KR', 'KRX', '서비스업', 'KRW', '삼성E&A'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성물산'), '028260', '삼성물산', 'KR', 'KRX', '유통업', 'KRW', '삼성물산'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성카드'), '029780', '삼성카드', 'KR', 'KRX', '금융업', 'KRW', '삼성카드'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'KT'), '030200', 'KT', 'KR', 'KRX', '통신업', 'KRW', 'KT'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LG유플러스'), '032640', 'LG유플러스', 'KR', 'KRX', '통신업', 'KRW', 'LG유플러스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성생명'), '032830', '삼성생명', 'KR', 'KRX', '금융업', 'KRW', '삼성생명'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'KT&G'), '033780', 'KT&G', 'KR', 'KRX', '제조업', 'KRW', 'KT&G'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '두산에너빌리티'), '034020', '두산에너빌리티', 'KR', 'KRX', '제조업', 'KRW', '두산에너빌리티'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LG디스플레이'), '034220', 'LG디스플레이', 'KR', 'KRX', '제조업', 'KRW', 'LG디스플레이'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SK'), '034730', 'SK', 'KR', 'KRX', '금융업', 'KRW', 'SK'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '강원랜드'), '035250', '강원랜드', 'KR', 'KRX', '오락·문화', 'KRW', '강원랜드'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'NAVER'), '035420', 'NAVER', 'KR', 'KRX', 'IT 서비스', 'KRW', 'NAVER'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '카카오'), '035720', '카카오', 'KR', 'KRX', 'IT 서비스', 'KRW', '카카오'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한국가스공사'), '036460', '한국가스공사', 'KR', 'KRX', '전기·가스업', 'KRW', '한국가스공사'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'NC'), '036570', 'NC', 'KR', 'KRX', 'IT 서비스', 'KRW', 'NC'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '키움증권'), '039490', '키움증권', 'KR', 'KRX', '금융업', 'KRW', '키움증권'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한화오션'), '042660', '한화오션', 'KR', 'KRX', '제조업', 'KRW', '한화오션'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한미반도체'), '042700', '한미반도체', 'KR', 'KRX', '제조업', 'KRW', '한미반도체'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '대우건설'), '047040', '대우건설', 'KR', 'KRX', '건설업', 'KRW', '대우건설'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '포스코인터내셔널'), '047050', '포스코인터내셔널', 'KR', 'KRX', '유통업', 'KRW', '포스코인터내셔널'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한국항공우주'), '047810', '한국항공우주', 'KR', 'KRX', '제조업', 'KRW', '한국항공우주'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LG생활건강'), '051900', 'LG생활건강', 'KR', 'KRX', '제조업', 'KRW', 'LG생활건강'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LG화학'), '051910', 'LG화학', 'KR', 'KRX', '제조업', 'KRW', 'LG화학'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '신한지주'), '055550', '신한지주', 'KR', 'KRX', '금융업', 'KRW', '신한지주'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '현대로템'), '064350', '현대로템', 'KR', 'KRX', '제조업', 'KRW', '현대로템'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LG전자'), '066570', 'LG전자', 'KR', 'KRX', '제조업', 'KRW', 'LG전자'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '셀트리온'), '068270', '셀트리온', 'KR', 'KRX', '제조업', 'KRW', '셀트리온'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한국금융지주'), '071050', '한국금융지주', 'KR', 'KRX', '금융업', 'KRW', '한국금융지주'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'GS'), '078930', 'GS', 'KR', 'KRX', '금융업', 'KRW', 'GS'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LIG디펜스앤에어로스페이스'), '079550', 'LIG디펜스앤에어로스페이스', 'KR', 'KRX', '제조업', 'KRW', 'LIG디펜스앤에어로스페이스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '현대글로비스'), '086280', '현대글로비스', 'KR', 'KRX', '운수창고업', 'KRW', '현대글로비스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '하나금융지주'), '086790', '하나금융지주', 'KR', 'KRX', '금융업', 'KRW', '하나금융지주'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '아모레퍼시픽'), '090430', '아모레퍼시픽', 'KR', 'KRX', '제조업', 'KRW', '아모레퍼시픽'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SK이노베이션'), '096770', 'SK이노베이션', 'KR', 'KRX', '제조업', 'KRW', 'SK이노베이션'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'KB금융'), '105560', 'KB금융', 'KR', 'KRX', '금융업', 'KRW', 'KB금융'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한미약품'), '128940', '한미약품', 'KR', 'KRX', '제조업', 'KRW', '한미약품'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '메리츠금융지주'), '138040', '메리츠금융지주', 'KR', 'KRX', '금융업', 'KRW', '메리츠금융지주'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한국타이어앤테크놀로지'), '161390', '한국타이어앤테크놀로지', 'KR', 'KRX', '제조업', 'KRW', '한국타이어앤테크놀로지'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한진칼'), '180640', '한진칼', 'KR', 'KRX', '금융업', 'KRW', '한진칼'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '삼성바이오로직스'), '207940', '삼성바이오로직스', 'KR', 'KRX', '제조업', 'KRW', '삼성바이오로직스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '두산밥캣'), '241560', '두산밥캣', 'KR', 'KRX', '제조업', 'KRW', '두산밥캣'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '넷마블'), '251270', '넷마블', 'KR', 'KRX', 'IT 서비스', 'KRW', '넷마블'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '크래프톤'), '259960', '크래프톤', 'KR', 'KRX', 'IT 서비스', 'KRW', '크래프톤'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'HD현대'), '267250', 'HD현대', 'KR', 'KRX', '금융업', 'KRW', 'HD현대'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'HD현대일렉트릭'), '267260', 'HD현대일렉트릭', 'KR', 'KRX', '제조업', 'KRW', 'HD현대일렉트릭'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '오리온'), '271560', '오리온', 'KR', 'KRX', '제조업', 'KRW', '오리온'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '한화시스템'), '272210', '한화시스템', 'KR', 'KRX', '제조업', 'KRW', '한화시스템'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '에이피알'), '278470', '에이피알', 'KR', 'KRX', '제조업', 'KRW', '에이피알'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '효성중공업'), '298040', '효성중공업', 'KR', 'KRX', '제조업', 'KRW', '효성중공업'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '현대오토에버'), '307950', '현대오토에버', 'KR', 'KRX', 'IT 서비스', 'KRW', '현대오토에버'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '우리금융지주'), '316140', '우리금융지주', 'KR', 'KRX', '금융업', 'KRW', '우리금융지주'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '카카오뱅크'), '323410', '카카오뱅크', 'KR', 'KRX', '금융업', 'KRW', '카카오뱅크'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SK바이오팜'), '326030', 'SK바이오팜', 'KR', 'KRX', '서비스업', 'KRW', 'SK바이오팜'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'HD현대중공업'), '329180', 'HD현대중공업', 'KR', 'KRX', '제조업', 'KRW', 'HD현대중공업'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '하이브'), '352820', '하이브', 'KR', 'KRX', '오락·문화', 'KRW', '하이브'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'LG에너지솔루션'), '373220', 'LG에너지솔루션', 'KR', 'KRX', '제조업', 'KRW', 'LG에너지솔루션'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '카카오페이'), '377300', '카카오페이', 'KR', 'KRX', '금융업', 'KRW', '카카오페이'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'SK스퀘어'), '402340', 'SK스퀘어', 'KR', 'KRX', '금융업', 'KRW', 'SK스퀘어'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'HD현대마린솔루션'), '443060', 'HD현대마린솔루션', 'KR', 'KRX', '서비스업', 'KRW', 'HD현대마린솔루션'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '두산로보틱스'), '454910', '두산로보틱스', 'KR', 'KRX', '제조업', 'KRW', '두산로보틱스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '日本たばこ産業'), '2914', '日本たばこ産業', 'JP', 'TSE', '식료품', 'JPY', '일본담배산업'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '信越化学工業'), '4063', '信越化学工業', 'JP', 'TSE', '화학', 'JPY', '신에츠화학공업'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '武田薬品工業'), '4502', '武田薬品工業', 'JP', 'TSE', '의약품', 'JPY', '다케다약품공업'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'フジクラ'), '5803', 'フジクラ', 'JP', 'TSE', '비철금속', 'JPY', '후지쿠라'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'リクルートホールディングス'), '6098', 'リクルートホールディングス', 'JP', 'TSE', '서비스업', 'JPY', '리크루트 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '日立製作所'), '6501', '日立製作所', 'JP', 'TSE', '전기기기', 'JPY', '히타치 제작소'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '三菱電機'), '6503', '三菱電機', 'JP', 'TSE', '전기기기', 'JPY', '미쓰비시전기'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'パナソニック　ホールディングス'), '6752', 'パナソニック　ホールディングス', 'JP', 'TSE', '전기기기', 'JPY', '파나소닉 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ソニーグループ'), '6758', 'ソニーグループ', 'JP', 'TSE', '전기기기', 'JPY', '소니 그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'アドバンテスト'), '6857', 'アドバンテスト', 'JP', 'TSE', '전기기기', 'JPY', '어드반테스트'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'キーエンス'), '6861', 'キーエンス', 'JP', 'TSE', '전기기기', 'JPY', '키엔스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '村田製作所'), '6981', '村田製作所', 'JP', 'TSE', '전기기기', 'JPY', '무라타 제작소'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '三菱重工業'), '7011', '三菱重工業', 'JP', 'TSE', '기계', 'JPY', '미쓰비시중공업'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'トヨタ自動車'), '7203', 'トヨタ自動車', 'JP', 'TSE', '운송장비', 'JPY', '도요타자동차'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＨＯＹＡ'), '7741', 'ＨＯＹＡ', 'JP', 'TSE', '정밀기기', 'JPY', '호야'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '任天堂'), '7974', '任天堂', 'JP', 'TSE', '기타 제품', 'JPY', '닌텐도'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '伊藤忠商事'), '8001', '伊藤忠商事', 'JP', 'TSE', '도매업', 'JPY', '이토추상사'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '三井物産'), '8031', '三井物産', 'JP', 'TSE', '도매업', 'JPY', '미쓰이물산'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '東京エレクトロン'), '8035', '東京エレクトロン', 'JP', 'TSE', '전기기기', 'JPY', '도쿄 일렉트론'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '住友商事'), '8053', '住友商事', 'JP', 'TSE', '도매업', 'JPY', '스미토모상사'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '三菱商事'), '8058', '三菱商事', 'JP', 'TSE', '도매업', 'JPY', '미쓰비시상사'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '三菱ＵＦＪフィナンシャル・グループ'), '8306', '三菱ＵＦＪフィナンシャル・グループ', 'JP', 'TSE', '은행업', 'JPY', '미쓰비시 UFJ 금융그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '三井住友フィナンシャルグループ'), '8316', '三井住友フィナンシャルグループ', 'JP', 'TSE', '은행업', 'JPY', '미쓰이스미토모 금융그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'みずほフィナンシャルグループ'), '8411', 'みずほフィナンシャルグループ', 'JP', 'TSE', '은행업', 'JPY', '미즈호 금융그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '東京海上ホールディングス'), '8766', '東京海上ホールディングス', 'JP', 'TSE', '보험업', 'JPY', '도쿄해상 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＮＴＴ'), '9432', 'ＮＴＴ', 'JP', 'TSE', '정보통신업', 'JPY', 'NTT'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＫＤＤＩ'), '9433', 'ＫＤＤＩ', 'JP', 'TSE', '정보통신업', 'JPY', 'KDDI'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ソフトバンク'), '9434', 'ソフトバンク', 'JP', 'TSE', '정보통신업', 'JPY', '소프트뱅크'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ファーストリテイリング'), '9983', 'ファーストリテイリング', 'JP', 'TSE', '소매업', 'JPY', '패스트 리테일링'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ソフトバンクグループ'), '9984', 'ソフトバンクグループ', 'JP', 'TSE', '정보통신업', 'JPY', '소프트뱅크 그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＩＮＰＥＸ'), '1605', 'ＩＮＰＥＸ', 'JP', 'TSE', '광업', 'JPY', '인펙스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '大和ハウス工業'), '1925', '大和ハウス工業', 'JP', 'TSE', '건설업', 'JPY', '다이와 하우스 공업'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '積水ハウス'), '1928', '積水ハウス', 'JP', 'TSE', '건설업', 'JPY', '세키스이 하우스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'アサヒグループホールディングス'), '2502', 'アサヒグループホールディングス', 'JP', 'TSE', '식료품', 'JPY', '아사히 그룹 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'キリンホールディングス'), '2503', 'キリンホールディングス', 'JP', 'TSE', '식료품', 'JPY', '기린 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '味の素'), '2802', '味の素', 'JP', 'TSE', '식료품', 'JPY', '아지노모토'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'キオクシアホールディングス'), '285A', 'キオクシアホールディングス', 'JP', 'TSE', '전기기기', 'JPY', '키옥시아 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'セブン＆アイ・ホールディングス'), '3382', 'セブン＆アイ・ホールディングス', 'JP', 'TSE', '소매업', 'JPY', '세븐앤아이 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '旭化成'), '3407', '旭化成', 'JP', 'TSE', '화학', 'JPY', '아사히카세이'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'レゾナック・ホールディングス'), '4004', 'レゾナック・ホールディングス', 'JP', 'TSE', '화학', 'JPY', '레조낙 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'イビデン'), '4062', 'イビデン', 'JP', 'TSE', '전기기기', 'JPY', '이비덴'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '三菱ケミカルグループ'), '4188', '三菱ケミカルグループ', 'JP', 'TSE', '화학', 'JPY', '미쓰비시 케미컬 그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '野村総合研究所'), '4307', '野村総合研究所', 'JP', 'TSE', '정보통신업', 'JPY', '노무라 종합연구소'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '花王'), '4452', '花王', 'JP', 'TSE', '화학', 'JPY', '카오'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'アステラス製薬'), '4503', 'アステラス製薬', 'JP', 'TSE', '의약품', 'JPY', '아스텔라스제약'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '塩野義製薬'), '4507', '塩野義製薬', 'JP', 'TSE', '의약품', 'JPY', '시오노기제약'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '中外製薬'), '4519', '中外製薬', 'JP', 'TSE', '의약품', 'JPY', '주가이제약'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'テルモ'), '4543', 'テルモ', 'JP', 'TSE', '정밀기기', 'JPY', '테루모'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '第一三共'), '4568', '第一三共', 'JP', 'TSE', '의약품', 'JPY', '다이이치산쿄'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '大塚ホールディングス'), '4578', '大塚ホールディングス', 'JP', 'TSE', '의약품', 'JPY', '오쓰카 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'オリエンタルランド'), '4661', 'オリエンタルランド', 'JP', 'TSE', '서비스업', 'JPY', '오리엔탈 랜드'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '富士フイルムホールディングス'), '4901', '富士フイルムホールディングス', 'JP', 'TSE', '화학', 'JPY', '후지필름 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＪＸ金属'), '5016', 'ＪＸ金属', 'JP', 'TSE', '비철금속', 'JPY', 'JX 금속'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＥＮＥＯＳホールディングス'), '5020', 'ＥＮＥＯＳホールディングス', 'JP', 'TSE', '석유·석탄 제품', 'JPY', '에네오스 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ブリヂストン'), '5108', 'ブリヂストン', 'JP', 'TSE', '고무 제품', 'JPY', '브리지스톤'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '日本製鉄'), '5401', '日本製鉄', 'JP', 'TSE', '철강', 'JPY', '일본제철'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '住友電気工業'), '5802', '住友電気工業', 'JP', 'TSE', '비철금속', 'JPY', '스미토모전기공업'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ディスコ'), '6146', 'ディスコ', 'JP', 'TSE', '기계', 'JPY', '디스코'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '日本郵政'), '6178', '日本郵政', 'JP', 'TSE', '서비스업', 'JPY', '일본우정'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＳＭＣ'), '6273', 'ＳＭＣ', 'JP', 'TSE', '기계', 'JPY', 'SMC'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '小松製作所'), '6301', '小松製作所', 'JP', 'TSE', '기계', 'JPY', '고마쓰 제작소'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'クボタ'), '6326', 'クボタ', 'JP', 'TSE', '기계', 'JPY', '구보타'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ダイキン工業'), '6367', 'ダイキン工業', 'JP', 'TSE', '기계', 'JPY', '다이킨공업'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '日本電気'), '6701', '日本電気', 'JP', 'TSE', '전기기기', 'JPY', '일본전기'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '富士通'), '6702', '富士通', 'JP', 'TSE', '전기기기', 'JPY', '후지쓰'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ルネサスエレクトロニクス'), '6723', 'ルネサスエレクトロニクス', 'JP', 'TSE', '전기기기', 'JPY', '르네사스 일렉트로닉스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＴＤＫ'), '6762', 'ＴＤＫ', 'JP', 'TSE', '전기기기', 'JPY', 'TDK'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'デンソー'), '6902', 'デンソー', 'JP', 'TSE', '운송장비', 'JPY', '덴소'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'レーザーテック'), '6920', 'レーザーテック', 'JP', 'TSE', '전기기기', 'JPY', '레이저테크'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ファナック'), '6954', 'ファナック', 'JP', 'TSE', '전기기기', 'JPY', '화낙'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '京セラ'), '6971', '京セラ', 'JP', 'TSE', '전기기기', 'JPY', '교세라'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＩＨＩ'), '7013', 'ＩＨＩ', 'JP', 'TSE', '기계', 'JPY', 'IHI'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ゆうちょ銀行'), '7182', 'ゆうちょ銀行', 'JP', 'TSE', '은행업', 'JPY', '유초은행'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '本田技研工業'), '7267', '本田技研工業', 'JP', 'TSE', '운송장비', 'JPY', '혼다자동차'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'スズキ'), '7269', 'スズキ', 'JP', 'TSE', '운송장비', 'JPY', '스즈키'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'シマノ'), '7309', 'シマノ', 'JP', 'TSE', '운송장비', 'JPY', '시마노'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'オリンパス'), '7733', 'オリンパス', 'JP', 'TSE', '정밀기기', 'JPY', '올림푸스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'キヤノン'), '7751', 'キヤノン', 'JP', 'TSE', '전기기기', 'JPY', '캐논'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'バンダイナムコホールディングス'), '7832', 'バンダイナムコホールディングス', 'JP', 'TSE', '기타 제품', 'JPY', '반다이남코 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'アシックス'), '7936', 'アシックス', 'JP', 'TSE', '기타 제품', 'JPY', '아식스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '丸紅'), '8002', '丸紅', 'JP', 'TSE', '도매업', 'JPY', '마루베니'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '豊田通商'), '8015', '豊田通商', 'JP', 'TSE', '도매업', 'JPY', '도요타통상'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'イオン'), '8267', 'イオン', 'JP', 'TSE', '소매업', 'JPY', '이온'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'りそなホールディングス'), '8308', 'りそなホールディングス', 'JP', 'TSE', '은행업', 'JPY', '리소나 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '三井住友トラストグループ'), '8309', '三井住友トラストグループ', 'JP', 'TSE', '은행업', 'JPY', '미쓰이스미토모 트러스트 그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'オリックス'), '8591', 'オリックス', 'JP', 'TSE', '기타 금융업', 'JPY', '오릭스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '野村ホールディングス'), '8604', '野村ホールディングス', 'JP', 'TSE', '증권·상품선물업', 'JPY', '노무라 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＳＯＭＰＯホールディングス'), '8630', 'ＳＯＭＰＯホールディングス', 'JP', 'TSE', '보험업', 'JPY', '솜포 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '日本取引所グループ'), '8697', '日本取引所グループ', 'JP', 'TSE', '기타 금융업', 'JPY', '일본거래소그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＭＳ＆ＡＤインシュアランスグループホールディングス'), '8725', 'ＭＳ＆ＡＤインシュアランスグループホールディングス', 'JP', 'TSE', '보험업', 'JPY', 'MS&AD 보험그룹 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '第一ライフグループ'), '8750', '第一ライフグループ', 'JP', 'TSE', '보험업', 'JPY', '다이이치 라이프 그룹'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '三井不動産'), '8801', '三井不動産', 'JP', 'TSE', '부동산업', 'JPY', '미쓰이부동산'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '三菱地所'), '8802', '三菱地所', 'JP', 'TSE', '부동산업', 'JPY', '미쓰비시지쇼'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '住友不動産'), '8830', '住友不動産', 'JP', 'TSE', '부동산업', 'JPY', '스미토모부동산'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '東日本旅客鉄道'), '9020', '東日本旅客鉄道', 'JP', 'TSE', '육상운송업', 'JPY', '동일본여객철도'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '東海旅客鉄道'), '9022', '東海旅客鉄道', 'JP', 'TSE', '육상운송업', 'JPY', '도카이여객철도'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '日本郵船'), '9101', '日本郵船', 'JP', 'TSE', '해운업', 'JPY', '일본우선'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = '商船三井'), '9104', '商船三井', 'JP', 'TSE', '해운업', 'JPY', '미쓰이상선'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'ＡＮＡホールディングス'), '9202', 'ＡＮＡホールディングス', 'JP', 'TSE', '항공운송업', 'JPY', 'ANA 홀딩스'),
  ((SELECT CASE WHEN COUNT(*) = 1 THEN MIN(company_id) END FROM companies WHERE name = 'セコム'), '9735', 'セコム', 'JP', 'TSE', '서비스업', 'JPY', '세콤')
ON DUPLICATE KEY UPDATE
  company_id = COALESCE(stocks.company_id, VALUES(company_id)),
  name = VALUES(name),
  sector = VALUES(sector),
  currency = VALUES(currency),
  name_ko = COALESCE(NULLIF(stocks.name_ko, ''), VALUES(name_ko));

COMMIT;