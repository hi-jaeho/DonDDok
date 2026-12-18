-- 종목명은 화면 표시용 한국어 통용 표기입니다.
-- stocks.name_ko 컬럼을 먼저 추가한 뒤 실행합니다.
USE donddok;

START TRANSACTION;

UPDATE stocks
SET name_ko = CASE ticker
  WHEN 'AAPL' THEN '애플'
  WHEN 'ADBE' THEN '어도비'
  WHEN 'AMAT' THEN '어플라이드 머티어리얼즈'
  WHEN 'AMD' THEN 'AMD'
  WHEN 'AMGN' THEN '암젠'
  WHEN 'AMZN' THEN '아마존'
  WHEN 'AVGO' THEN '브로드컴'
  WHEN 'BKNG' THEN '부킹 홀딩스'
  WHEN 'CMCSA' THEN '컴캐스트 A'
  WHEN 'COST' THEN '코스트코'
  WHEN 'CSCO' THEN '시스코 시스템즈'
  WHEN 'GILD' THEN '길리어드 사이언시스'
  WHEN 'GM' THEN '제너럴 모터스'
  WHEN 'GOOG' THEN '알파벳 C'
  WHEN 'GOOGL' THEN '알파벳 A'
  WHEN 'INTC' THEN '인텔'
  WHEN 'INTU' THEN '인튜이트'
  WHEN 'ISRG' THEN '인튜이티브 서지컬'
  WHEN 'LIN' THEN '린데'
  WHEN 'LRCX' THEN '램 리서치'
  WHEN 'MDLZ' THEN '몬델리즈 인터내셔널 A'
  WHEN 'META' THEN '메타 플랫폼스 A'
  WHEN 'MSFT' THEN '마이크로소프트'
  WHEN 'MU' THEN '마이크론 테크놀로지'
  WHEN 'NFLX' THEN '넷플릭스'
  WHEN 'NVDA' THEN '엔비디아'
  WHEN 'PANW' THEN '팔로알토 네트웍스'
  WHEN 'PEP' THEN '펩시코'
  WHEN 'PLTR' THEN '팔란티어 테크놀로지스 A'
  WHEN 'QCOM' THEN '퀄컴'
  WHEN 'SBUX' THEN '스타벅스'
  WHEN 'SNDK' THEN '샌디스크'
  WHEN 'TMUS' THEN 'T모바일 US'
  WHEN 'TSLA' THEN '테슬라'
  WHEN 'TXN' THEN '텍사스 인스트루먼트'
  WHEN 'WMT' THEN '월마트'
END
WHERE country = 'US'
  AND market = 'NASDAQ'
  AND (name_ko IS NULL OR name_ko = '')
  AND ticker IN (
    'AAPL', 'ADBE', 'AMAT', 'AMD', 'AMGN', 'AMZN', 'AVGO', 'BKNG',
    'CMCSA', 'COST', 'CSCO', 'GILD', 'GM', 'GOOG', 'GOOGL', 'INTC',
    'INTU', 'ISRG', 'LIN', 'LRCX', 'MDLZ', 'META', 'MSFT', 'MU',
    'NFLX', 'NVDA', 'PANW', 'PEP', 'PLTR', 'QCOM', 'SBUX', 'SNDK',
    'TMUS', 'TSLA', 'TXN', 'WMT'
  );

UPDATE stocks
SET name_ko = CASE ticker
  WHEN 'ABBV' THEN '애브비'
  WHEN 'ABT' THEN '애보트 래버러토리스'
  WHEN 'ACN' THEN '액센츄어 A'
  WHEN 'AMT' THEN '아메리칸 타워'
  WHEN 'ANET' THEN '아리스타 네트웍스'
  WHEN 'AXP' THEN '아메리칸 익스프레스'
  WHEN 'BA' THEN '보잉'
  WHEN 'BAC' THEN '뱅크 오브 아메리카'
  WHEN 'BLK' THEN '블랙록'
  WHEN 'BMY' THEN '브리스톨 마이어스 스퀴브'
  WHEN 'BNY' THEN '뱅크 오브 뉴욕 멜론'
  WHEN 'BRK.B' THEN '버크셔 해서웨이 B'
  WHEN 'C' THEN '씨티그룹'
  WHEN 'CAT' THEN '캐터필러'
  WHEN 'COF' THEN '캐피털 원 파이낸셜'
  WHEN 'COP' THEN '코노코필립스'
  WHEN 'CRM' THEN '세일즈포스'
  WHEN 'CVS' THEN 'CVS 헬스'
  WHEN 'CVX' THEN '셰브론'
  WHEN 'DE' THEN '디어'
  WHEN 'DELL' THEN '델 테크놀로지스 C'
  WHEN 'DHR' THEN '다나허'
  WHEN 'DIS' THEN '월트 디즈니'
  WHEN 'DUK' THEN '듀크 에너지'
  WHEN 'EMR' THEN '에머슨 일렉트릭'
  WHEN 'FDX' THEN '페덱스'
  WHEN 'GD' THEN '제너럴 다이내믹스'
  WHEN 'GE' THEN 'GE 에어로스페이스'
  WHEN 'GEV' THEN 'GE 버노바'
  WHEN 'GS' THEN '골드만삭스'
  WHEN 'HD' THEN '홈디포'
  WHEN 'IBM' THEN 'IBM'
  WHEN 'JNJ' THEN '존슨앤드존슨'
  WHEN 'JPM' THEN 'JP모건 체이스'
  WHEN 'KO' THEN '코카콜라'
  WHEN 'LLY' THEN '일라이 릴리'
  WHEN 'LMT' THEN '록히드 마틴'
  WHEN 'LOW' THEN '로우스'
  WHEN 'MA' THEN '마스터카드 A'
  WHEN 'MCD' THEN '맥도날드'
  WHEN 'MDT' THEN '메드트로닉'
  WHEN 'MMM' THEN '쓰리엠'
  WHEN 'MO' THEN '알트리아 그룹'
  WHEN 'MRK' THEN '머크'
  WHEN 'MS' THEN '모건 스탠리'
  WHEN 'NEE' THEN '넥스트에라 에너지'
  WHEN 'NOW' THEN '서비스나우'
  WHEN 'ORCL' THEN '오라클'
  WHEN 'PFE' THEN '화이자'
  WHEN 'PG' THEN '프록터 앤드 갬블'
  WHEN 'PM' THEN '필립 모리스 인터내셔널'
  WHEN 'RTX' THEN 'RTX'
  WHEN 'SCHW' THEN '찰스 슈왑'
  WHEN 'SO' THEN '서던 컴퍼니'
  WHEN 'T' THEN 'AT&T'
  WHEN 'TMO' THEN '써모 피셔 사이언티픽'
  WHEN 'UBER' THEN '우버 테크놀로지스'
  WHEN 'UNH' THEN '유나이티드헬스 그룹'
  WHEN 'UNP' THEN '유니언 퍼시픽'
  WHEN 'UPS' THEN '유나이티드 파셀 서비스 B'
  WHEN 'USB' THEN 'US 뱅코프'
  WHEN 'V' THEN '비자 A'
  WHEN 'VZ' THEN '버라이즌 커뮤니케이션스'
  WHEN 'WFC' THEN '웰스파고'
  WHEN 'XOM' THEN '엑슨모빌'
END
WHERE country = 'US'
  AND market = 'NYSE'
  AND (name_ko IS NULL OR name_ko = '')
  AND ticker IN (
    'ABBV', 'ABT', 'ACN', 'AMT', 'ANET', 'AXP', 'BA', 'BAC',
    'BLK', 'BMY', 'BNY', 'BRK.B', 'C', 'CAT', 'COF', 'COP',
    'CRM', 'CVS', 'CVX', 'DE', 'DELL', 'DHR', 'DIS', 'DUK',
    'EMR', 'FDX', 'GD', 'GE', 'GEV', 'GS', 'HD', 'IBM',
    'JNJ', 'JPM', 'KO', 'LLY', 'LMT', 'LOW', 'MA', 'MCD',
    'MDT', 'MMM', 'MO', 'MRK', 'MS', 'NEE', 'NOW', 'ORCL',
    'PFE', 'PG', 'PM', 'RTX', 'SCHW', 'SO', 'T', 'TMO',
    'UBER', 'UNH', 'UNP', 'UPS', 'USB', 'V', 'VZ', 'WFC',
    'XOM'
  );

UPDATE stocks
SET name_ko = CASE ticker
  WHEN '2914' THEN '일본담배산업'
  WHEN '4063' THEN '신에츠화학공업'
  WHEN '4502' THEN '다케다약품공업'
  WHEN '5803' THEN '후지쿠라'
  WHEN '6098' THEN '리크루트 홀딩스'
  WHEN '6501' THEN '히타치 제작소'
  WHEN '6503' THEN '미쓰비시전기'
  WHEN '6752' THEN '파나소닉 홀딩스'
  WHEN '6758' THEN '소니 그룹'
  WHEN '6857' THEN '어드반테스트'
  WHEN '6861' THEN '키엔스'
  WHEN '6981' THEN '무라타 제작소'
  WHEN '7011' THEN '미쓰비시중공업'
  WHEN '7203' THEN '도요타자동차'
  WHEN '7741' THEN '호야'
  WHEN '7974' THEN '닌텐도'
  WHEN '8001' THEN '이토추상사'
  WHEN '8031' THEN '미쓰이물산'
  WHEN '8035' THEN '도쿄 일렉트론'
  WHEN '8053' THEN '스미토모상사'
  WHEN '8058' THEN '미쓰비시상사'
  WHEN '8306' THEN '미쓰비시 UFJ 금융그룹'
  WHEN '8316' THEN '미쓰이스미토모 금융그룹'
  WHEN '8411' THEN '미즈호 금융그룹'
  WHEN '8766' THEN '도쿄해상 홀딩스'
  WHEN '9432' THEN 'NTT'
  WHEN '9433' THEN 'KDDI'
  WHEN '9434' THEN '소프트뱅크'
  WHEN '9983' THEN '패스트 리테일링'
  WHEN '9984' THEN '소프트뱅크 그룹'
  WHEN '1605' THEN '인펙스'
  WHEN '1925' THEN '다이와 하우스 공업'
  WHEN '1928' THEN '세키스이 하우스'
  WHEN '2502' THEN '아사히 그룹 홀딩스'
  WHEN '2503' THEN '기린 홀딩스'
  WHEN '2802' THEN '아지노모토'
  WHEN '285A' THEN '키옥시아 홀딩스'
  WHEN '3382' THEN '세븐앤아이 홀딩스'
  WHEN '3407' THEN '아사히카세이'
  WHEN '4004' THEN '레조낙 홀딩스'
  WHEN '4062' THEN '이비덴'
  WHEN '4188' THEN '미쓰비시 케미컬 그룹'
  WHEN '4307' THEN '노무라 종합연구소'
  WHEN '4452' THEN '카오'
  WHEN '4503' THEN '아스텔라스제약'
  WHEN '4507' THEN '시오노기제약'
  WHEN '4519' THEN '주가이제약'
  WHEN '4543' THEN '테루모'
  WHEN '4568' THEN '다이이치산쿄'
  WHEN '4578' THEN '오쓰카 홀딩스'
  WHEN '4661' THEN '오리엔탈 랜드'
  WHEN '4901' THEN '후지필름 홀딩스'
  WHEN '5016' THEN 'JX 금속'
  WHEN '5020' THEN '에네오스 홀딩스'
  WHEN '5108' THEN '브리지스톤'
  WHEN '5401' THEN '일본제철'
  WHEN '5802' THEN '스미토모전기공업'
  WHEN '6146' THEN '디스코'
  WHEN '6178' THEN '일본우정'
  WHEN '6273' THEN 'SMC'
  WHEN '6301' THEN '고마쓰 제작소'
  WHEN '6326' THEN '구보타'
  WHEN '6367' THEN '다이킨공업'
  WHEN '6701' THEN '일본전기'
  WHEN '6702' THEN '후지쓰'
  WHEN '6723' THEN '르네사스 일렉트로닉스'
  WHEN '6762' THEN 'TDK'
  WHEN '6902' THEN '덴소'
  WHEN '6920' THEN '레이저테크'
  WHEN '6954' THEN '화낙'
  WHEN '6971' THEN '교세라'
  WHEN '7013' THEN 'IHI'
  WHEN '7182' THEN '유초은행'
  WHEN '7267' THEN '혼다자동차'
  WHEN '7269' THEN '스즈키'
  WHEN '7309' THEN '시마노'
  WHEN '7733' THEN '올림푸스'
  WHEN '7751' THEN '캐논'
  WHEN '7832' THEN '반다이남코 홀딩스'
  WHEN '7936' THEN '아식스'
  WHEN '8002' THEN '마루베니'
  WHEN '8015' THEN '도요타통상'
  WHEN '8267' THEN '이온'
  WHEN '8308' THEN '리소나 홀딩스'
  WHEN '8309' THEN '미쓰이스미토모 트러스트 그룹'
  WHEN '8591' THEN '오릭스'
  WHEN '8604' THEN '노무라 홀딩스'
  WHEN '8630' THEN '솜포 홀딩스'
  WHEN '8697' THEN '일본거래소그룹'
  WHEN '8725' THEN 'MS&AD 보험그룹 홀딩스'
  WHEN '8750' THEN '다이이치 라이프 그룹'
  WHEN '8801' THEN '미쓰이부동산'
  WHEN '8802' THEN '미쓰비시지쇼'
  WHEN '8830' THEN '스미토모부동산'
  WHEN '9020' THEN '동일본여객철도'
  WHEN '9022' THEN '도카이여객철도'
  WHEN '9101' THEN '일본우선'
  WHEN '9104' THEN '미쓰이상선'
  WHEN '9202' THEN 'ANA 홀딩스'
  WHEN '9735' THEN '세콤'
END
WHERE country = 'JP'
  AND market = 'TSE'
  AND (name_ko IS NULL OR name_ko = '')
  AND ticker IN (
    '2914', '4063', '4502', '5803', '6098', '6501', '6503', '6752',
    '6758', '6857', '6861', '6981', '7011', '7203', '7741', '7974',
    '8001', '8031', '8035', '8053', '8058', '8306', '8316', '8411',
    '8766', '9432', '9433', '9434', '9983', '9984', '1605', '1925',
    '1928', '2502', '2503', '2802', '285A', '3382', '3407', '4004',
    '4062', '4188', '4307', '4452', '4503', '4507', '4519', '4543',
    '4568', '4578', '4661', '4901', '5016', '5020', '5108', '5401',
    '5802', '6146', '6178', '6273', '6301', '6326', '6367', '6701',
    '6702', '6723', '6762', '6902', '6920', '6954', '6971', '7013',
    '7182', '7267', '7269', '7309', '7733', '7751', '7832', '7936',
    '8002', '8015', '8267', '8308', '8309', '8591', '8604', '8630',
    '8697', '8725', '8750', '8801', '8802', '8830', '9020', '9022',
    '9101', '9104', '9202', '9735'
  );

UPDATE stocks
SET name_ko = CASE ticker
  WHEN '000100' THEN '유한양행'
  WHEN '000150' THEN '두산'
  WHEN '000270' THEN '기아'
  WHEN '000660' THEN 'SK하이닉스'
  WHEN '000720' THEN '현대건설'
  WHEN '000810' THEN '삼성화재'
  WHEN '003230' THEN '삼양식품'
  WHEN '003490' THEN '대한항공'
  WHEN '003550' THEN 'LG'
  WHEN '003670' THEN '포스코퓨처엠'
  WHEN '004020' THEN '현대제철'
  WHEN '005380' THEN '현대차'
  WHEN '005490' THEN 'POSCO홀딩스'
  WHEN '005830' THEN 'DB손해보험'
  WHEN '005930' THEN '삼성전자'
  WHEN '005940' THEN 'NH투자증권'
  WHEN '006260' THEN 'LS'
  WHEN '006400' THEN '삼성SDI'
  WHEN '006800' THEN '미래에셋증권'
  WHEN '007660' THEN '이수페타시스'
  WHEN '009150' THEN '삼성전기'
  WHEN '009540' THEN 'HD한국조선해양'
  WHEN '009830' THEN '한화솔루션'
  WHEN '010120' THEN 'LS ELECTRIC'
  WHEN '010130' THEN '고려아연'
  WHEN '010140' THEN '삼성중공업'
  WHEN '010950' THEN 'S-Oil'
  WHEN '011070' THEN 'LG이노텍'
  WHEN '011200' THEN 'HMM'
  WHEN '011790' THEN 'SKC'
  WHEN '012330' THEN '현대모비스'
  WHEN '012450' THEN '한화에어로스페이스'
  WHEN '0126Z0' THEN '삼성에피스홀딩스'
  WHEN '015760' THEN '한국전력'
  WHEN '016360' THEN '삼성증권'
  WHEN '017670' THEN 'SK텔레콤'
  WHEN '018260' THEN '삼성에스디에스'
  WHEN '021240' THEN '코웨이'
  WHEN '022100' THEN '포스코DX'
  WHEN '024110' THEN '기업은행'
  WHEN '028050' THEN '삼성E&A'
  WHEN '028260' THEN '삼성물산'
  WHEN '029780' THEN '삼성카드'
  WHEN '030200' THEN 'KT'
  WHEN '032640' THEN 'LG유플러스'
  WHEN '032830' THEN '삼성생명'
  WHEN '033780' THEN 'KT&G'
  WHEN '034020' THEN '두산에너빌리티'
  WHEN '034220' THEN 'LG디스플레이'
  WHEN '034730' THEN 'SK'
  WHEN '035250' THEN '강원랜드'
  WHEN '035420' THEN 'NAVER'
  WHEN '035720' THEN '카카오'
  WHEN '036460' THEN '한국가스공사'
  WHEN '036570' THEN 'NC'
  WHEN '039490' THEN '키움증권'
  WHEN '042660' THEN '한화오션'
  WHEN '042700' THEN '한미반도체'
  WHEN '047040' THEN '대우건설'
  WHEN '047050' THEN '포스코인터내셔널'
  WHEN '047810' THEN '한국항공우주'
  WHEN '051900' THEN 'LG생활건강'
  WHEN '051910' THEN 'LG화학'
  WHEN '055550' THEN '신한지주'
  WHEN '064350' THEN '현대로템'
  WHEN '066570' THEN 'LG전자'
  WHEN '068270' THEN '셀트리온'
  WHEN '071050' THEN '한국금융지주'
  WHEN '078930' THEN 'GS'
  WHEN '079550' THEN 'LIG디펜스앤에어로스페이스'
  WHEN '086280' THEN '현대글로비스'
  WHEN '086790' THEN '하나금융지주'
  WHEN '090430' THEN '아모레퍼시픽'
  WHEN '096770' THEN 'SK이노베이션'
  WHEN '105560' THEN 'KB금융'
  WHEN '128940' THEN '한미약품'
  WHEN '138040' THEN '메리츠금융지주'
  WHEN '161390' THEN '한국타이어앤테크놀로지'
  WHEN '180640' THEN '한진칼'
  WHEN '207940' THEN '삼성바이오로직스'
  WHEN '241560' THEN '두산밥캣'
  WHEN '251270' THEN '넷마블'
  WHEN '259960' THEN '크래프톤'
  WHEN '267250' THEN 'HD현대'
  WHEN '267260' THEN 'HD현대일렉트릭'
  WHEN '271560' THEN '오리온'
  WHEN '272210' THEN '한화시스템'
  WHEN '278470' THEN '에이피알'
  WHEN '298040' THEN '효성중공업'
  WHEN '307950' THEN '현대오토에버'
  WHEN '316140' THEN '우리금융지주'
  WHEN '323410' THEN '카카오뱅크'
  WHEN '326030' THEN 'SK바이오팜'
  WHEN '329180' THEN 'HD현대중공업'
  WHEN '352820' THEN '하이브'
  WHEN '373220' THEN 'LG에너지솔루션'
  WHEN '377300' THEN '카카오페이'
  WHEN '402340' THEN 'SK스퀘어'
  WHEN '443060' THEN 'HD현대마린솔루션'
  WHEN '454910' THEN '두산로보틱스'
END
WHERE country = 'KR'
  AND market = 'KRX'
  AND (name_ko IS NULL OR name_ko = '')
  AND ticker IN (
    '000100', '000150', '000270', '000660', '000720', '000810', '003230', '003490',
    '003550', '003670', '004020', '005380', '005490', '005830', '005930', '005940',
    '006260', '006400', '006800', '007660', '009150', '009540', '009830', '010120',
    '010130', '010140', '010950', '011070', '011200', '011790', '012330', '012450',
    '0126Z0', '015760', '016360', '017670', '018260', '021240', '022100', '024110',
    '028050', '028260', '029780', '030200', '032640', '032830', '033780', '034020',
    '034220', '034730', '035250', '035420', '035720', '036460', '036570', '039490',
    '042660', '042700', '047040', '047050', '047810', '051900', '051910', '055550',
    '064350', '066570', '068270', '071050', '078930', '079550', '086280', '086790',
    '090430', '096770', '105560', '128940', '138040', '161390', '180640', '207940',
    '241560', '251270', '259960', '267250', '267260', '271560', '272210', '278470',
    '298040', '307950', '316140', '323410', '326030', '329180', '352820', '373220',
    '377300', '402340', '443060', '454910'
  );

COMMIT;

SELECT country, COUNT(*) AS total_stocks,
       COUNT(NULLIF(name_ko, '')) AS stocks_with_korean_name
FROM stocks
WHERE country IN ('KR', 'US', 'JP')
GROUP BY country
ORDER BY country;
