-- 돈똑 MySQL 8.0 신규 설치용
-- 기존 DB는 필요한 데이터를 백업한 뒤 별도로 정리하고 이 파일 전체를 실행합니다.
-- 스키마 22개와 종목 301개를 등록하며 업종은 시장별 분류를 한국어로 표시합니다.
SET NAMES utf8mb4;

-- Donddok MySQL 8.0 | 신규 설치용 | 총 22개 테이블
CREATE DATABASE IF NOT EXISTS donddok
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE donddok;

CREATE TABLE users (
  user_id BIGINT NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nickname VARCHAR(50) NOT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  active_email VARCHAR(255) GENERATED ALWAYS AS (CASE WHEN is_deleted = 0 THEN email ELSE NULL END) STORED,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uk_users_active_email (active_email),
  KEY idx_users_deleted (is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE companies (
  company_id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  dart_corp_code CHAR(8) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (company_id),
  UNIQUE KEY uk_companies_dart_code (dart_corp_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE company_relations (
  relation_id BIGINT NOT NULL AUTO_INCREMENT,
  company_id BIGINT NOT NULL,
  related_company_id BIGINT NOT NULL,
  relation_type VARCHAR(30) NOT NULL,
  verification_status ENUM('VERIFIED','ESTIMATED') NOT NULL,
  trade_items TEXT NULL,
  ownership_ratio DECIMAL(7,4) NULL,
  revenue_ratio DECIMAL(7,4) NULL,
  ai_impact_summary TEXT NULL,
  source_provider VARCHAR(100) NOT NULL,
  source_url VARCHAR(1000) NOT NULL,
  evidence_text TEXT NULL,
  reference_date DATE NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (relation_id),
  KEY idx_company_relations_company_date (company_id, reference_date DESC),
  KEY idx_company_relations_related (related_company_id),
  CONSTRAINT fk_company_relations_company FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_company_relations_related FOREIGN KEY (related_company_id) REFERENCES companies (company_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_company_relations_distinct CHECK (company_id <> related_company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stocks (
  stock_id BIGINT NOT NULL AUTO_INCREMENT,
  company_id BIGINT NULL,
  ticker VARCHAR(20) NOT NULL,
  name VARCHAR(100) NOT NULL,
  name_ko VARCHAR(100) NULL,
  country VARCHAR(10) NOT NULL,
  market VARCHAR(30) NOT NULL,
  sector VARCHAR(60) NULL,
  currency VARCHAR(10) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (stock_id),
  UNIQUE KEY uk_stocks_market_ticker (country, market, ticker),
  KEY idx_stocks_name (name),
  KEY idx_stocks_market_active (country, market, is_active),
  CONSTRAINT fk_stocks_company_id FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE company_financials (
  financial_id BIGINT NOT NULL AUTO_INCREMENT,
  company_id BIGINT NOT NULL,
  fiscal_year SMALLINT UNSIGNED NOT NULL,
  period ENUM('FY','Q1','Q2','Q3','Q4') NOT NULL,
  statement_type ENUM('CFS','OFS') NOT NULL,
  revenue DECIMAL(24,2) NULL,
  operating_profit DECIMAL(24,2) NULL,
  net_income DECIMAL(24,2) NULL,
  currency CHAR(3) NOT NULL,
  source_provider VARCHAR(30) NOT NULL,
  source_report_id VARCHAR(100) NOT NULL,
  comparison_report_id VARCHAR(100) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (financial_id),
  UNIQUE KEY uk_company_financials_period (company_id, fiscal_year, period, statement_type),
  CONSTRAINT fk_company_financials_company_id FOREIGN KEY (company_id) REFERENCES companies (company_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ai_stock_analyses (
  analysis_id BIGINT NOT NULL AUTO_INCREMENT,
  stock_id BIGINT NOT NULL,
  disclosure_quarter VARCHAR(20) NOT NULL,
  disclosure_source VARCHAR(50) NOT NULL,
  disclosed_at DATE NOT NULL,
  summary_status VARCHAR(50) NULL,
  analysis_sources JSON NULL,
  profitability_analysis TEXT NULL,
  profitability_status VARCHAR(50) NULL,
  growth_analysis TEXT NULL,
  growth_status VARCHAR(50) NULL,
  risk_status VARCHAR(50) NULL,
  summary TEXT NOT NULL,
  strengths TEXT NOT NULL,
  risks TEXT NOT NULL,
  checkpoints JSON NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (analysis_id),
  KEY idx_ai_analyses_stock_disclosed (stock_id, disclosed_at DESC),
  KEY idx_ai_analyses_deleted (is_deleted),
  CONSTRAINT fk_ai_stock_analyses_stock_id FOREIGN KEY (stock_id) REFERENCES stocks (stock_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE portfolios (
  portfolio_id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  portfolio_name VARCHAR(100) NOT NULL,
  description VARCHAR(500) NULL,
  base_currency VARCHAR(10) NOT NULL DEFAULT 'KRW',
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  active_user_id BIGINT GENERATED ALWAYS AS (CASE WHEN is_deleted = 0 THEN user_id ELSE NULL END) STORED,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (portfolio_id),
  UNIQUE KEY uk_portfolios_active_user (active_user_id),
  KEY idx_portfolios_user_deleted (user_id, is_deleted),
  CONSTRAINT fk_portfolios_user_id FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE portfolio_holdings (
  holding_id BIGINT NOT NULL AUTO_INCREMENT,
  portfolio_id BIGINT NOT NULL,
  stock_id BIGINT NOT NULL,
  quantity DECIMAL(18,4) NOT NULL,
  avg_buy_price DECIMAL(18,4) NOT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (holding_id),
  UNIQUE KEY uk_holdings_portfolio_stock (portfolio_id, stock_id),
  KEY idx_holdings_stock (stock_id),
  KEY idx_holdings_portfolio_deleted (portfolio_id, is_deleted),
  CONSTRAINT fk_portfolio_holdings_portfolio_id FOREIGN KEY (portfolio_id) REFERENCES portfolios (portfolio_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_portfolio_holdings_stock_id FOREIGN KEY (stock_id) REFERENCES stocks (stock_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE daily_market_reports (
  market_report_id BIGINT NOT NULL AUTO_INCREMENT,
  report_date DATE NOT NULL,
  published_at DATETIME NOT NULL,
  title VARCHAR(200) NOT NULL,
  market_summary TEXT NOT NULL,
  market_trend_report TEXT NOT NULL,
  market_sentiment ENUM('BULLISH','MILDLY_BULLISH','NEUTRAL','MILDLY_BEARISH','BEARISH') NOT NULL,
  macro_highlights TEXT NULL,
  audio_title VARCHAR(150) NULL,
  audio_url VARCHAR(500) NULL,
  audio_duration_sec INT NULL,
  source_label VARCHAR(120) NULL,
  PRIMARY KEY (market_report_id),
  UNIQUE KEY uk_daily_market_reports_date (report_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE daily_market_report_news (
  news_id BIGINT NOT NULL AUTO_INCREMENT,
  market_report_id BIGINT NOT NULL,
  title VARCHAR(500) NOT NULL,
  publisher VARCHAR(150) NOT NULL,
  published_at DATETIME NOT NULL,
  news_url VARCHAR(1000) NOT NULL,
  PRIMARY KEY (news_id),
  KEY idx_market_report_news_published (market_report_id, published_at DESC),
  CONSTRAINT fk_market_report_news_report FOREIGN KEY (market_report_id) REFERENCES daily_market_reports (market_report_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE daily_market_report_indices (
  market_report_id BIGINT NOT NULL,
  index_code VARCHAR(30) NOT NULL,
  index_value DECIMAL(18,4) NOT NULL,
  change_points DECIMAL(18,4) NULL,
  PRIMARY KEY (market_report_id, index_code),
  CONSTRAINT fk_market_report_indices_report FOREIGN KEY (market_report_id) REFERENCES daily_market_reports (market_report_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE daily_market_report_sectors (
  market_report_id BIGINT NOT NULL,
  market VARCHAR(30) NOT NULL,
  sector_name VARCHAR(100) NOT NULL,
  change_percent DECIMAL(9,4) NOT NULL,
  summary VARCHAR(500) NOT NULL,
  PRIMARY KEY (market_report_id, market, sector_name),
  CONSTRAINT fk_market_report_sectors_report FOREIGN KEY (market_report_id) REFERENCES daily_market_reports (market_report_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE daily_portfolio_reports (
  portfolio_report_id BIGINT NOT NULL AUTO_INCREMENT,
  market_report_id BIGINT NOT NULL,
  portfolio_id BIGINT NOT NULL,
  title VARCHAR(200) NOT NULL,
  valuation_currency CHAR(3) NOT NULL,
  key_contributing_stocks TEXT NULL,
  key_contributing_sectors TEXT NULL,
  positive_factors TEXT NULL,
  cautions TEXT NULL,
  checklist JSON NULL,
  personalized_summary TEXT NOT NULL,
  impact_analysis TEXT NOT NULL,
  action_items TEXT NULL,
  generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (portfolio_report_id),
  UNIQUE KEY uk_daily_portfolio_report (market_report_id, portfolio_id),
  KEY idx_daily_portfolio_reports_portfolio (portfolio_id, generated_at DESC),
  CONSTRAINT fk_daily_portfolio_reports_market_report_id FOREIGN KEY (market_report_id) REFERENCES daily_market_reports (market_report_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_daily_portfolio_reports_portfolio_id FOREIGN KEY (portfolio_id) REFERENCES portfolios (portfolio_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE daily_portfolio_report_holdings (
  snapshot_holding_id BIGINT NOT NULL AUTO_INCREMENT,
  portfolio_report_id BIGINT NOT NULL,
  stock_id BIGINT NOT NULL,
  quantity DECIMAL(18,4) NOT NULL,
  avg_buy_price DECIMAL(18,4) NOT NULL,
  reference_price DECIMAL(18,4) NULL,
  market_value_at_generation DECIMAL(20,4) NULL,
  weight_percent DECIMAL(8,4) NULL,
  captured_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (snapshot_holding_id),
  UNIQUE KEY uk_report_snapshot_stock (portfolio_report_id, stock_id),
  KEY idx_report_snapshot_stock (stock_id),
  CONSTRAINT fk_daily_portfolio_report_holdings_portfolio_report_id FOREIGN KEY (portfolio_report_id) REFERENCES daily_portfolio_reports (portfolio_report_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_daily_portfolio_report_holdings_stock_id FOREIGN KEY (stock_id) REFERENCES stocks (stock_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE daily_portfolio_report_contributions (
  portfolio_report_id BIGINT NOT NULL,
  stock_id BIGINT NOT NULL,
  company_name VARCHAR(100) NOT NULL,
  weight_percent DECIMAL(8,4) NULL,
  change_amount DECIMAL(24,4) NULL,
  change_percent DECIMAL(12,4) NULL,
  summary VARCHAR(500) NOT NULL,
  PRIMARY KEY (portfolio_report_id, stock_id),
  CONSTRAINT fk_portfolio_contributions_holding FOREIGN KEY (portfolio_report_id, stock_id) REFERENCES daily_portfolio_report_holdings (portfolio_report_id, stock_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE chat_sessions (
  session_id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  title VARCHAR(120) NOT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id),
  KEY idx_chat_sessions_user_created (user_id, is_deleted, created_at DESC),
  CONSTRAINT fk_chat_sessions_user_id FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE chat_messages (
  message_id BIGINT NOT NULL AUTO_INCREMENT,
  session_id BIGINT NOT NULL,
  role VARCHAR(20) NOT NULL,
  content TEXT NOT NULL,
  referenced_stock_id BIGINT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (message_id),
  KEY idx_chat_messages_session_created (session_id, is_deleted, created_at ASC),
  CONSTRAINT fk_chat_messages_session_id FOREIGN KEY (session_id) REFERENCES chat_sessions (session_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_chat_messages_referenced_stock_id FOREIGN KEY (referenced_stock_id) REFERENCES stocks (stock_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE community_posts (
  post_id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  category VARCHAR(20) NOT NULL,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  view_count INT NOT NULL DEFAULT 0,
  like_count INT NOT NULL DEFAULT 0,
  is_recommended TINYINT(1) NOT NULL DEFAULT 0,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id),
  KEY idx_posts_category_created (category, is_deleted, created_at DESC),
  KEY idx_posts_recommended_likes (is_recommended, is_deleted, like_count DESC),
  KEY idx_posts_user_deleted (user_id, is_deleted),
  CONSTRAINT fk_community_posts_user_id FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE post_stock_tags (
  post_id BIGINT NOT NULL,
  stock_id BIGINT NOT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id, stock_id),
  KEY idx_post_stock_tags_stock (stock_id, is_deleted),
  CONSTRAINT fk_post_stock_tags_post_id FOREIGN KEY (post_id) REFERENCES community_posts (post_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_post_stock_tags_stock_id FOREIGN KEY (stock_id) REFERENCES stocks (stock_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE post_portfolio_snapshots (
  snapshot_id BIGINT NOT NULL AUTO_INCREMENT,
  post_id BIGINT NOT NULL,
  portfolio_id BIGINT NULL,
  privacy_scope VARCHAR(20) NOT NULL,
  total_return_rate DECIMAL(8,2) NULL,
  total_value DECIMAL(20,2) NULL,
  holdings_snapshot JSON NOT NULL,
  captured_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  active_post_id BIGINT GENERATED ALWAYS AS (CASE WHEN is_deleted = 0 THEN post_id ELSE NULL END) STORED,
  PRIMARY KEY (snapshot_id),
  UNIQUE KEY uk_post_snapshot_active_post (active_post_id),
  KEY idx_post_snapshot_portfolio (portfolio_id),
  CONSTRAINT fk_post_portfolio_snapshots_post_id FOREIGN KEY (post_id) REFERENCES community_posts (post_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_post_portfolio_snapshots_portfolio_id FOREIGN KEY (portfolio_id) REFERENCES portfolios (portfolio_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE post_likes (
  post_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id, user_id),
  KEY idx_post_likes_user (user_id, is_deleted),
  CONSTRAINT fk_post_likes_post_id FOREIGN KEY (post_id) REFERENCES community_posts (post_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_post_likes_user_id FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE post_comments (
  comment_id BIGINT NOT NULL AUTO_INCREMENT,
  post_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  content TEXT NOT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (comment_id),
  KEY idx_post_comments_post_created (post_id, is_deleted, created_at ASC),
  KEY idx_post_comments_user_deleted (user_id, is_deleted),
  CONSTRAINT fk_post_comments_post_id FOREIGN KEY (post_id) REFERENCES community_posts (post_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_post_comments_user_id FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

USE donddok;

DROP TEMPORARY TABLE IF EXISTS stock_seed;
-- 실제 컬럼의 문자 집합과 비교 규칙을 그대로 사용합니다.
CREATE TEMPORARY TABLE stock_seed (
  PRIMARY KEY (country, market, ticker)
) ENGINE=InnoDB
SELECT stock.ticker, stock.name, stock.country, stock.market,
       stock.sector, stock.currency, company.name AS company_name
FROM stocks AS stock
CROSS JOIN companies AS company
WHERE 1 = 0;

INSERT INTO stock_seed (ticker, name, country, market, sector, currency, company_name)
VALUES
  ('AAPL', 'APPLE', 'US', 'NASDAQ', '정보기술', 'USD', 'APPLE'),
  ('ABBV', 'ABBVIE', 'US', 'NYSE', '헬스케어', 'USD', 'ABBVIE'),
  ('ABT', 'ABBOTT LABORATORIES', 'US', 'NYSE', '헬스케어', 'USD', 'ABBOTT LABORATORIES'),
  ('ACN', 'ACCENTURE PLC CLASS A', 'US', 'NYSE', '정보기술', 'USD', 'ACCENTURE PLC CLASS A'),
  ('ADBE', 'ADOBE INC', 'US', 'NASDAQ', '정보기술', 'USD', 'ADOBE INC'),
  ('AMAT', 'APPLIED MATERIAL', 'US', 'NASDAQ', '정보기술', 'USD', 'APPLIED MATERIAL'),
  ('AMD', 'ADVANCED MICRO DEVICES', 'US', 'NASDAQ', '정보기술', 'USD', 'ADVANCED MICRO DEVICES'),
  ('AMGN', 'AMGEN INC', 'US', 'NASDAQ', '헬스케어', 'USD', 'AMGEN INC'),
  ('AMT', 'AMERICAN TOWER REIT', 'US', 'NYSE', '부동산', 'USD', 'AMERICAN TOWER REIT'),
  ('AMZN', 'AMAZON.COM INC', 'US', 'NASDAQ', '경기소비재', 'USD', 'AMAZON.COM INC'),
  ('ANET', 'ARISTA NETWORKS', 'US', 'NYSE', '정보기술', 'USD', 'ARISTA NETWORKS'),
  ('AVGO', 'BROADCOM INC', 'US', 'NASDAQ', '정보기술', 'USD', 'BROADCOM INC'),
  ('AXP', 'AMERICAN EXPRESS', 'US', 'NYSE', '금융', 'USD', 'AMERICAN EXPRESS'),
  ('BA', 'BOEING', 'US', 'NYSE', '산업재', 'USD', 'BOEING'),
  ('BAC', 'BANK OF AMERICA', 'US', 'NYSE', '금융', 'USD', 'BANK OF AMERICA'),
  ('BKNG', 'BOOKING HOLDINGS', 'US', 'NASDAQ', '경기소비재', 'USD', 'BOOKING HOLDINGS'),
  ('BLK', 'BLACKROCK', 'US', 'NYSE', '금융', 'USD', 'BLACKROCK'),
  ('BMY', 'BRISTOL MYERS SQUIBB', 'US', 'NYSE', '헬스케어', 'USD', 'BRISTOL MYERS SQUIBB'),
  ('BNY', 'BANK OF NEW YORK MELLON CORP', 'US', 'NYSE', '금융', 'USD', 'BANK OF NEW YORK MELLON CORP'),
  ('BRK.B', 'BERKSHIRE HATHAWAY INC CLASS B', 'US', 'NYSE', '금융', 'USD', 'BERKSHIRE HATHAWAY INC CLASS B'),
  ('C', 'CITIGROUP', 'US', 'NYSE', '금융', 'USD', 'CITIGROUP'),
  ('CAT', 'CATERPILLAR INC', 'US', 'NYSE', '산업재', 'USD', 'CATERPILLAR INC'),
  ('CMCSA', 'COMCAST CLASS A', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', 'COMCAST CLASS A'),
  ('COF', 'CAPITAL ONE FINANCIAL CORP', 'US', 'NYSE', '금융', 'USD', 'CAPITAL ONE FINANCIAL CORP'),
  ('COP', 'CONOCOPHILLIPS', 'US', 'NYSE', '에너지', 'USD', 'CONOCOPHILLIPS'),
  ('COST', 'COSTCO WHOLESALE CORP', 'US', 'NASDAQ', '필수소비재', 'USD', 'COSTCO WHOLESALE CORP'),
  ('CRM', 'SALESFORCE', 'US', 'NYSE', '정보기술', 'USD', 'SALESFORCE'),
  ('CSCO', 'CISCO SYSTEMS INC', 'US', 'NASDAQ', '정보기술', 'USD', 'CISCO SYSTEMS INC'),
  ('CVS', 'CVS HEALTH', 'US', 'NYSE', '헬스케어', 'USD', 'CVS HEALTH'),
  ('CVX', 'CHEVRON', 'US', 'NYSE', '에너지', 'USD', 'CHEVRON'),
  ('DE', 'DEERE', 'US', 'NYSE', '산업재', 'USD', 'DEERE'),
  ('DELL', 'DELL TECHNOLOGIES INC CLASS C', 'US', 'NYSE', '정보기술', 'USD', 'DELL TECHNOLOGIES INC CLASS C'),
  ('DHR', 'DANAHER', 'US', 'NYSE', '헬스케어', 'USD', 'DANAHER'),
  ('DIS', 'WALT DISNEY', 'US', 'NYSE', '커뮤니케이션 서비스', 'USD', 'WALT DISNEY'),
  ('DUK', 'DUKE ENERGY CORP', 'US', 'NYSE', '유틸리티', 'USD', 'DUKE ENERGY CORP'),
  ('EMR', 'EMERSON ELECTRIC', 'US', 'NYSE', '산업재', 'USD', 'EMERSON ELECTRIC'),
  ('FDX', 'FEDEX CORP', 'US', 'NYSE', '산업재', 'USD', 'FEDEX CORP'),
  ('GD', 'GENERAL DYNAMICS CORP', 'US', 'NYSE', '산업재', 'USD', 'GENERAL DYNAMICS CORP'),
  ('GE', 'GE AEROSPACE', 'US', 'NYSE', '산업재', 'USD', 'GE AEROSPACE'),
  ('GEV', 'GE VERNOVA', 'US', 'NYSE', '산업재', 'USD', 'GE VERNOVA'),
  ('GILD', 'GILEAD SCIENCES', 'US', 'NASDAQ', '헬스케어', 'USD', 'GILEAD SCIENCES'),
  ('GM', 'GENERAL MOTORS', 'US', 'NASDAQ', '경기소비재', 'USD', 'GENERAL MOTORS'),
  ('GOOG', 'ALPHABET CLASS C', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', 'ALPHABET'),
  ('GOOGL', 'ALPHABET CLASS A', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', 'ALPHABET'),
  ('GS', 'GOLDMAN SACHS GROUP', 'US', 'NYSE', '금융', 'USD', 'GOLDMAN SACHS GROUP'),
  ('HD', 'HOME DEPOT', 'US', 'NYSE', '경기소비재', 'USD', 'HOME DEPOT'),
  ('IBM', 'INTERNATIONAL BUSINESS MACHINES CO', 'US', 'NYSE', '정보기술', 'USD', 'INTERNATIONAL BUSINESS MACHINES CO'),
  ('INTC', 'INTEL CORPORATION', 'US', 'NASDAQ', '정보기술', 'USD', 'INTEL CORPORATION'),
  ('INTU', 'INTUIT', 'US', 'NASDAQ', '정보기술', 'USD', 'INTUIT'),
  ('ISRG', 'INTUITIVE SURGICAL', 'US', 'NASDAQ', '헬스케어', 'USD', 'INTUITIVE SURGICAL'),
  ('JNJ', 'JOHNSON & JOHNSON', 'US', 'NYSE', '헬스케어', 'USD', 'JOHNSON & JOHNSON'),
  ('JPM', 'JPMORGAN CHASE & CO', 'US', 'NYSE', '금융', 'USD', 'JPMORGAN CHASE & CO'),
  ('KO', 'COCA-COLA', 'US', 'NYSE', '필수소비재', 'USD', 'COCA-COLA'),
  ('LIN', 'LINDE PLC', 'US', 'NASDAQ', '소재', 'USD', 'LINDE PLC'),
  ('LLY', 'ELI LILLY', 'US', 'NYSE', '헬스케어', 'USD', 'ELI LILLY'),
  ('LMT', 'LOCKHEED MARTIN', 'US', 'NYSE', '산업재', 'USD', 'LOCKHEED MARTIN'),
  ('LOW', 'LOWES COMPANIES INC', 'US', 'NYSE', '경기소비재', 'USD', 'LOWES COMPANIES INC'),
  ('LRCX', 'LAM RESEARCH', 'US', 'NASDAQ', '정보기술', 'USD', 'LAM RESEARCH'),
  ('MA', 'MASTERCARD CLASS A', 'US', 'NYSE', '금융', 'USD', 'MASTERCARD CLASS A'),
  ('MCD', 'MCDONALDS CORP', 'US', 'NYSE', '경기소비재', 'USD', 'MCDONALDS CORP'),
  ('MDLZ', 'MONDELEZ INTERNATIONAL CLASS A', 'US', 'NASDAQ', '필수소비재', 'USD', 'MONDELEZ INTERNATIONAL CLASS A'),
  ('MDT', 'MEDTRONIC PLC', 'US', 'NYSE', '헬스케어', 'USD', 'MEDTRONIC PLC'),
  ('META', 'META PLATFORMS CLASS A', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', 'META PLATFORMS CLASS A'),
  ('MMM', '3M', 'US', 'NYSE', '산업재', 'USD', '3M'),
  ('MO', 'ALTRIA GROUP', 'US', 'NYSE', '필수소비재', 'USD', 'ALTRIA GROUP'),
  ('MRK', 'MERCK & CO', 'US', 'NYSE', '헬스케어', 'USD', 'MERCK & CO'),
  ('MS', 'MORGAN STANLEY', 'US', 'NYSE', '금융', 'USD', 'MORGAN STANLEY'),
  ('MSFT', 'MICROSOFT', 'US', 'NASDAQ', '정보기술', 'USD', 'MICROSOFT'),
  ('MU', 'MICRON TECHNOLOGY', 'US', 'NASDAQ', '정보기술', 'USD', 'MICRON TECHNOLOGY'),
  ('NEE', 'NEXTERA ENERGY', 'US', 'NYSE', '유틸리티', 'USD', 'NEXTERA ENERGY'),
  ('NFLX', 'NETFLIX', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', 'NETFLIX'),
  ('NOW', 'SERVICENOW', 'US', 'NYSE', '정보기술', 'USD', 'SERVICENOW'),
  ('NVDA', 'NVIDIA', 'US', 'NASDAQ', '정보기술', 'USD', 'NVIDIA'),
  ('ORCL', 'ORACLE', 'US', 'NYSE', '정보기술', 'USD', 'ORACLE'),
  ('PANW', 'PALO ALTO NETWORKS', 'US', 'NASDAQ', '정보기술', 'USD', 'PALO ALTO NETWORKS'),
  ('PEP', 'PEPSICO', 'US', 'NASDAQ', '필수소비재', 'USD', 'PEPSICO'),
  ('PFE', 'PFIZER', 'US', 'NYSE', '헬스케어', 'USD', 'PFIZER'),
  ('PG', 'PROCTER & GAMBLE', 'US', 'NYSE', '필수소비재', 'USD', 'PROCTER & GAMBLE'),
  ('PLTR', 'PALANTIR TECHNOLOGIES CLASS A', 'US', 'NASDAQ', '정보기술', 'USD', 'PALANTIR TECHNOLOGIES CLASS A'),
  ('PM', 'PHILIP MORRIS INTERNATIONAL', 'US', 'NYSE', '필수소비재', 'USD', 'PHILIP MORRIS INTERNATIONAL'),
  ('QCOM', 'QUALCOMM', 'US', 'NASDAQ', '정보기술', 'USD', 'QUALCOMM'),
  ('RTX', 'RTX', 'US', 'NYSE', '산업재', 'USD', 'RTX'),
  ('SBUX', 'STARBUCKS', 'US', 'NASDAQ', '경기소비재', 'USD', 'STARBUCKS'),
  ('SCHW', 'CHARLES SCHWAB', 'US', 'NYSE', '금융', 'USD', 'CHARLES SCHWAB'),
  ('SNDK', 'SANDISK', 'US', 'NASDAQ', '정보기술', 'USD', 'SANDISK'),
  ('SO', 'SOUTHERN', 'US', 'NYSE', '유틸리티', 'USD', 'SOUTHERN'),
  ('T', 'AT&T', 'US', 'NYSE', '커뮤니케이션 서비스', 'USD', 'AT&T'),
  ('TMO', 'THERMO FISHER SCIENTIFIC', 'US', 'NYSE', '헬스케어', 'USD', 'THERMO FISHER SCIENTIFIC'),
  ('TMUS', 'T MOBILE US INC', 'US', 'NASDAQ', '커뮤니케이션 서비스', 'USD', 'T MOBILE US INC'),
  ('TSLA', 'TESLA INC', 'US', 'NASDAQ', '경기소비재', 'USD', 'TESLA INC'),
  ('TXN', 'TEXAS INSTRUMENT', 'US', 'NASDAQ', '정보기술', 'USD', 'TEXAS INSTRUMENT'),
  ('UBER', 'UBER TECHNOLOGIES', 'US', 'NYSE', '산업재', 'USD', 'UBER TECHNOLOGIES'),
  ('UNH', 'UNITEDHEALTH GROUP', 'US', 'NYSE', '헬스케어', 'USD', 'UNITEDHEALTH GROUP'),
  ('UNP', 'UNION PACIFIC', 'US', 'NYSE', '산업재', 'USD', 'UNION PACIFIC'),
  ('UPS', 'UNITED PARCEL SERVICE INC CLASS B', 'US', 'NYSE', '산업재', 'USD', 'UNITED PARCEL SERVICE INC CLASS B'),
  ('USB', 'US BANCORP', 'US', 'NYSE', '금융', 'USD', 'US BANCORP'),
  ('V', 'VISA CLASS A', 'US', 'NYSE', '금융', 'USD', 'VISA CLASS A'),
  ('VZ', 'VERIZON COMMUNICATIONS INC', 'US', 'NYSE', '커뮤니케이션 서비스', 'USD', 'VERIZON COMMUNICATIONS INC'),
  ('WFC', 'WELLS FARGO', 'US', 'NYSE', '금융', 'USD', 'WELLS FARGO'),
  ('WMT', 'WALMART', 'US', 'NASDAQ', '필수소비재', 'USD', 'WALMART'),
  ('XOM', 'EXXONMOBIL HOLDINGS CORP', 'US', 'NYSE', '에너지', 'USD', 'EXXONMOBIL HOLDINGS CORP'),
  ('000100', '유한양행', 'KR', 'KRX', '제조업', 'KRW', '유한양행'),
  ('000150', '두산', 'KR', 'KRX', '제조업', 'KRW', '두산'),
  ('000270', '기아', 'KR', 'KRX', '제조업', 'KRW', '기아'),
  ('000660', 'SK하이닉스', 'KR', 'KRX', '제조업', 'KRW', 'SK하이닉스'),
  ('000720', '현대건설', 'KR', 'KRX', '건설업', 'KRW', '현대건설'),
  ('000810', '삼성화재', 'KR', 'KRX', '금융업', 'KRW', '삼성화재'),
  ('003230', '삼양식품', 'KR', 'KRX', '제조업', 'KRW', '삼양식품'),
  ('003490', '대한항공', 'KR', 'KRX', '운수창고업', 'KRW', '대한항공'),
  ('003550', 'LG', 'KR', 'KRX', '금융업', 'KRW', 'LG'),
  ('003670', '포스코퓨처엠', 'KR', 'KRX', '제조업', 'KRW', '포스코퓨처엠'),
  ('004020', '현대제철', 'KR', 'KRX', '제조업', 'KRW', '현대제철'),
  ('005380', '현대차', 'KR', 'KRX', '제조업', 'KRW', '현대차'),
  ('005490', 'POSCO홀딩스', 'KR', 'KRX', '제조업', 'KRW', 'POSCO홀딩스'),
  ('005830', 'DB손해보험', 'KR', 'KRX', '금융업', 'KRW', 'DB손해보험'),
  ('005930', '삼성전자', 'KR', 'KRX', '제조업', 'KRW', '삼성전자'),
  ('005940', 'NH투자증권', 'KR', 'KRX', '금융업', 'KRW', 'NH투자증권'),
  ('006260', 'LS', 'KR', 'KRX', '금융업', 'KRW', 'LS'),
  ('006400', '삼성SDI', 'KR', 'KRX', '제조업', 'KRW', '삼성SDI'),
  ('006800', '미래에셋증권', 'KR', 'KRX', '금융업', 'KRW', '미래에셋증권'),
  ('007660', '이수페타시스', 'KR', 'KRX', '제조업', 'KRW', '이수페타시스'),
  ('009150', '삼성전기', 'KR', 'KRX', '제조업', 'KRW', '삼성전기'),
  ('009540', 'HD한국조선해양', 'KR', 'KRX', '금융업', 'KRW', 'HD한국조선해양'),
  ('009830', '한화솔루션', 'KR', 'KRX', '제조업', 'KRW', '한화솔루션'),
  ('010120', 'LS ELECTRIC', 'KR', 'KRX', '제조업', 'KRW', 'LS ELECTRIC'),
  ('010130', '고려아연', 'KR', 'KRX', '제조업', 'KRW', '고려아연'),
  ('010140', '삼성중공업', 'KR', 'KRX', '제조업', 'KRW', '삼성중공업'),
  ('010950', 'S-Oil', 'KR', 'KRX', '제조업', 'KRW', 'S-Oil'),
  ('011070', 'LG이노텍', 'KR', 'KRX', '제조업', 'KRW', 'LG이노텍'),
  ('011200', 'HMM', 'KR', 'KRX', '운수창고업', 'KRW', 'HMM'),
  ('011790', 'SKC', 'KR', 'KRX', '제조업', 'KRW', 'SKC'),
  ('012330', '현대모비스', 'KR', 'KRX', '제조업', 'KRW', '현대모비스'),
  ('012450', '한화에어로스페이스', 'KR', 'KRX', '제조업', 'KRW', '한화에어로스페이스'),
  ('0126Z0', '삼성에피스홀딩스', 'KR', 'KRX', '금융업', 'KRW', '삼성에피스홀딩스'),
  ('015760', '한국전력', 'KR', 'KRX', '전기·가스업', 'KRW', '한국전력'),
  ('016360', '삼성증권', 'KR', 'KRX', '금융업', 'KRW', '삼성증권'),
  ('017670', 'SK텔레콤', 'KR', 'KRX', '통신업', 'KRW', 'SK텔레콤'),
  ('018260', '삼성에스디에스', 'KR', 'KRX', 'IT 서비스', 'KRW', '삼성에스디에스'),
  ('021240', '코웨이', 'KR', 'KRX', '서비스업', 'KRW', '코웨이'),
  ('022100', '포스코DX', 'KR', 'KRX', '서비스업', 'KRW', '포스코DX'),
  ('024110', '기업은행', 'KR', 'KRX', '금융업', 'KRW', '기업은행'),
  ('028050', '삼성E&A', 'KR', 'KRX', '서비스업', 'KRW', '삼성E&A'),
  ('028260', '삼성물산', 'KR', 'KRX', '유통업', 'KRW', '삼성물산'),
  ('029780', '삼성카드', 'KR', 'KRX', '금융업', 'KRW', '삼성카드'),
  ('030200', 'KT', 'KR', 'KRX', '통신업', 'KRW', 'KT'),
  ('032640', 'LG유플러스', 'KR', 'KRX', '통신업', 'KRW', 'LG유플러스'),
  ('032830', '삼성생명', 'KR', 'KRX', '금융업', 'KRW', '삼성생명'),
  ('033780', 'KT&G', 'KR', 'KRX', '제조업', 'KRW', 'KT&G'),
  ('034020', '두산에너빌리티', 'KR', 'KRX', '제조업', 'KRW', '두산에너빌리티'),
  ('034220', 'LG디스플레이', 'KR', 'KRX', '제조업', 'KRW', 'LG디스플레이'),
  ('034730', 'SK', 'KR', 'KRX', '금융업', 'KRW', 'SK'),
  ('035250', '강원랜드', 'KR', 'KRX', '오락·문화', 'KRW', '강원랜드'),
  ('035420', 'NAVER', 'KR', 'KRX', 'IT 서비스', 'KRW', 'NAVER'),
  ('035720', '카카오', 'KR', 'KRX', 'IT 서비스', 'KRW', '카카오'),
  ('036460', '한국가스공사', 'KR', 'KRX', '전기·가스업', 'KRW', '한국가스공사'),
  ('036570', 'NC', 'KR', 'KRX', 'IT 서비스', 'KRW', 'NC'),
  ('039490', '키움증권', 'KR', 'KRX', '금융업', 'KRW', '키움증권'),
  ('042660', '한화오션', 'KR', 'KRX', '제조업', 'KRW', '한화오션'),
  ('042700', '한미반도체', 'KR', 'KRX', '제조업', 'KRW', '한미반도체'),
  ('047040', '대우건설', 'KR', 'KRX', '건설업', 'KRW', '대우건설'),
  ('047050', '포스코인터내셔널', 'KR', 'KRX', '유통업', 'KRW', '포스코인터내셔널'),
  ('047810', '한국항공우주', 'KR', 'KRX', '제조업', 'KRW', '한국항공우주'),
  ('051900', 'LG생활건강', 'KR', 'KRX', '제조업', 'KRW', 'LG생활건강'),
  ('051910', 'LG화학', 'KR', 'KRX', '제조업', 'KRW', 'LG화학'),
  ('055550', '신한지주', 'KR', 'KRX', '금융업', 'KRW', '신한지주'),
  ('064350', '현대로템', 'KR', 'KRX', '제조업', 'KRW', '현대로템'),
  ('066570', 'LG전자', 'KR', 'KRX', '제조업', 'KRW', 'LG전자'),
  ('068270', '셀트리온', 'KR', 'KRX', '제조업', 'KRW', '셀트리온'),
  ('071050', '한국금융지주', 'KR', 'KRX', '금융업', 'KRW', '한국금융지주'),
  ('078930', 'GS', 'KR', 'KRX', '금융업', 'KRW', 'GS'),
  ('079550', 'LIG디펜스앤에어로스페이스', 'KR', 'KRX', '제조업', 'KRW', 'LIG디펜스앤에어로스페이스'),
  ('086280', '현대글로비스', 'KR', 'KRX', '운수창고업', 'KRW', '현대글로비스'),
  ('086790', '하나금융지주', 'KR', 'KRX', '금융업', 'KRW', '하나금융지주'),
  ('090430', '아모레퍼시픽', 'KR', 'KRX', '제조업', 'KRW', '아모레퍼시픽'),
  ('096770', 'SK이노베이션', 'KR', 'KRX', '제조업', 'KRW', 'SK이노베이션'),
  ('105560', 'KB금융', 'KR', 'KRX', '금융업', 'KRW', 'KB금융'),
  ('128940', '한미약품', 'KR', 'KRX', '제조업', 'KRW', '한미약품'),
  ('138040', '메리츠금융지주', 'KR', 'KRX', '금융업', 'KRW', '메리츠금융지주'),
  ('161390', '한국타이어앤테크놀로지', 'KR', 'KRX', '제조업', 'KRW', '한국타이어앤테크놀로지'),
  ('180640', '한진칼', 'KR', 'KRX', '금융업', 'KRW', '한진칼'),
  ('207940', '삼성바이오로직스', 'KR', 'KRX', '제조업', 'KRW', '삼성바이오로직스'),
  ('241560', '두산밥캣', 'KR', 'KRX', '제조업', 'KRW', '두산밥캣'),
  ('251270', '넷마블', 'KR', 'KRX', 'IT 서비스', 'KRW', '넷마블'),
  ('259960', '크래프톤', 'KR', 'KRX', 'IT 서비스', 'KRW', '크래프톤'),
  ('267250', 'HD현대', 'KR', 'KRX', '금융업', 'KRW', 'HD현대'),
  ('267260', 'HD현대일렉트릭', 'KR', 'KRX', '제조업', 'KRW', 'HD현대일렉트릭'),
  ('271560', '오리온', 'KR', 'KRX', '제조업', 'KRW', '오리온'),
  ('272210', '한화시스템', 'KR', 'KRX', '제조업', 'KRW', '한화시스템'),
  ('278470', '에이피알', 'KR', 'KRX', '제조업', 'KRW', '에이피알'),
  ('298040', '효성중공업', 'KR', 'KRX', '제조업', 'KRW', '효성중공업'),
  ('307950', '현대오토에버', 'KR', 'KRX', 'IT 서비스', 'KRW', '현대오토에버'),
  ('316140', '우리금융지주', 'KR', 'KRX', '금융업', 'KRW', '우리금융지주'),
  ('323410', '카카오뱅크', 'KR', 'KRX', '금융업', 'KRW', '카카오뱅크'),
  ('326030', 'SK바이오팜', 'KR', 'KRX', '서비스업', 'KRW', 'SK바이오팜'),
  ('329180', 'HD현대중공업', 'KR', 'KRX', '제조업', 'KRW', 'HD현대중공업'),
  ('352820', '하이브', 'KR', 'KRX', '오락·문화', 'KRW', '하이브'),
  ('373220', 'LG에너지솔루션', 'KR', 'KRX', '제조업', 'KRW', 'LG에너지솔루션'),
  ('377300', '카카오페이', 'KR', 'KRX', '금융업', 'KRW', '카카오페이'),
  ('402340', 'SK스퀘어', 'KR', 'KRX', '금융업', 'KRW', 'SK스퀘어'),
  ('443060', 'HD현대마린솔루션', 'KR', 'KRX', '서비스업', 'KRW', 'HD현대마린솔루션'),
  ('454910', '두산로보틱스', 'KR', 'KRX', '제조업', 'KRW', '두산로보틱스'),
  ('2914', '日本たばこ産業', 'JP', 'TSE', '식료품', 'JPY', '日本たばこ産業'),
  ('4063', '信越化学工業', 'JP', 'TSE', '화학', 'JPY', '信越化学工業'),
  ('4502', '武田薬品工業', 'JP', 'TSE', '의약품', 'JPY', '武田薬品工業'),
  ('5803', 'フジクラ', 'JP', 'TSE', '비철금속', 'JPY', 'フジクラ'),
  ('6098', 'リクルートホールディングス', 'JP', 'TSE', '서비스업', 'JPY', 'リクルートホールディングス'),
  ('6501', '日立製作所', 'JP', 'TSE', '전기기기', 'JPY', '日立製作所'),
  ('6503', '三菱電機', 'JP', 'TSE', '전기기기', 'JPY', '三菱電機'),
  ('6752', 'パナソニック　ホールディングス', 'JP', 'TSE', '전기기기', 'JPY', 'パナソニック　ホールディングス'),
  ('6758', 'ソニーグループ', 'JP', 'TSE', '전기기기', 'JPY', 'ソニーグループ'),
  ('6857', 'アドバンテスト', 'JP', 'TSE', '전기기기', 'JPY', 'アドバンテスト'),
  ('6861', 'キーエンス', 'JP', 'TSE', '전기기기', 'JPY', 'キーエンス'),
  ('6981', '村田製作所', 'JP', 'TSE', '전기기기', 'JPY', '村田製作所'),
  ('7011', '三菱重工業', 'JP', 'TSE', '기계', 'JPY', '三菱重工業'),
  ('7203', 'トヨタ自動車', 'JP', 'TSE', '운송장비', 'JPY', 'トヨタ自動車'),
  ('7741', 'ＨＯＹＡ', 'JP', 'TSE', '정밀기기', 'JPY', 'ＨＯＹＡ'),
  ('7974', '任天堂', 'JP', 'TSE', '기타 제품', 'JPY', '任天堂'),
  ('8001', '伊藤忠商事', 'JP', 'TSE', '도매업', 'JPY', '伊藤忠商事'),
  ('8031', '三井物産', 'JP', 'TSE', '도매업', 'JPY', '三井物産'),
  ('8035', '東京エレクトロン', 'JP', 'TSE', '전기기기', 'JPY', '東京エレクトロン'),
  ('8053', '住友商事', 'JP', 'TSE', '도매업', 'JPY', '住友商事'),
  ('8058', '三菱商事', 'JP', 'TSE', '도매업', 'JPY', '三菱商事'),
  ('8306', '三菱ＵＦＪフィナンシャル・グループ', 'JP', 'TSE', '은행업', 'JPY', '三菱ＵＦＪフィナンシャル・グループ'),
  ('8316', '三井住友フィナンシャルグループ', 'JP', 'TSE', '은행업', 'JPY', '三井住友フィナンシャルグループ'),
  ('8411', 'みずほフィナンシャルグループ', 'JP', 'TSE', '은행업', 'JPY', 'みずほフィナンシャルグループ'),
  ('8766', '東京海上ホールディングス', 'JP', 'TSE', '보험업', 'JPY', '東京海上ホールディングス'),
  ('9432', 'ＮＴＴ', 'JP', 'TSE', '정보통신업', 'JPY', 'ＮＴＴ'),
  ('9433', 'ＫＤＤＩ', 'JP', 'TSE', '정보통신업', 'JPY', 'ＫＤＤＩ'),
  ('9434', 'ソフトバンク', 'JP', 'TSE', '정보통신업', 'JPY', 'ソフトバンク'),
  ('9983', 'ファーストリテイリング', 'JP', 'TSE', '소매업', 'JPY', 'ファーストリテイリング'),
  ('9984', 'ソフトバンクグループ', 'JP', 'TSE', '정보통신업', 'JPY', 'ソフトバンクグループ'),
  ('1605', 'ＩＮＰＥＸ', 'JP', 'TSE', '광업', 'JPY', 'ＩＮＰＥＸ'),
  ('1925', '大和ハウス工業', 'JP', 'TSE', '건설업', 'JPY', '大和ハウス工業'),
  ('1928', '積水ハウス', 'JP', 'TSE', '건설업', 'JPY', '積水ハウス'),
  ('2502', 'アサヒグループホールディングス', 'JP', 'TSE', '식료품', 'JPY', 'アサヒグループホールディングス'),
  ('2503', 'キリンホールディングス', 'JP', 'TSE', '식료품', 'JPY', 'キリンホールディングス'),
  ('2802', '味の素', 'JP', 'TSE', '식료품', 'JPY', '味の素'),
  ('285A', 'キオクシアホールディングス', 'JP', 'TSE', '전기기기', 'JPY', 'キオクシアホールディングス'),
  ('3382', 'セブン＆アイ・ホールディングス', 'JP', 'TSE', '소매업', 'JPY', 'セブン＆アイ・ホールディングス'),
  ('3407', '旭化成', 'JP', 'TSE', '화학', 'JPY', '旭化成'),
  ('4004', 'レゾナック・ホールディングス', 'JP', 'TSE', '화학', 'JPY', 'レゾナック・ホールディングス'),
  ('4062', 'イビデン', 'JP', 'TSE', '전기기기', 'JPY', 'イビデン'),
  ('4188', '三菱ケミカルグループ', 'JP', 'TSE', '화학', 'JPY', '三菱ケミカルグループ'),
  ('4307', '野村総合研究所', 'JP', 'TSE', '정보통신업', 'JPY', '野村総合研究所'),
  ('4452', '花王', 'JP', 'TSE', '화학', 'JPY', '花王'),
  ('4503', 'アステラス製薬', 'JP', 'TSE', '의약품', 'JPY', 'アステラス製薬'),
  ('4507', '塩野義製薬', 'JP', 'TSE', '의약품', 'JPY', '塩野義製薬'),
  ('4519', '中外製薬', 'JP', 'TSE', '의약품', 'JPY', '中外製薬'),
  ('4543', 'テルモ', 'JP', 'TSE', '정밀기기', 'JPY', 'テルモ'),
  ('4568', '第一三共', 'JP', 'TSE', '의약품', 'JPY', '第一三共'),
  ('4578', '大塚ホールディングス', 'JP', 'TSE', '의약품', 'JPY', '大塚ホールディングス'),
  ('4661', 'オリエンタルランド', 'JP', 'TSE', '서비스업', 'JPY', 'オリエンタルランド'),
  ('4901', '富士フイルムホールディングス', 'JP', 'TSE', '화학', 'JPY', '富士フイルムホールディングス'),
  ('5016', 'ＪＸ金属', 'JP', 'TSE', '비철금속', 'JPY', 'ＪＸ金属'),
  ('5020', 'ＥＮＥＯＳホールディングス', 'JP', 'TSE', '석유·석탄 제품', 'JPY', 'ＥＮＥＯＳホールディングス'),
  ('5108', 'ブリヂストン', 'JP', 'TSE', '고무 제품', 'JPY', 'ブリヂストン'),
  ('5401', '日本製鉄', 'JP', 'TSE', '철강', 'JPY', '日本製鉄'),
  ('5802', '住友電気工業', 'JP', 'TSE', '비철금속', 'JPY', '住友電気工業'),
  ('6146', 'ディスコ', 'JP', 'TSE', '기계', 'JPY', 'ディスコ'),
  ('6178', '日本郵政', 'JP', 'TSE', '서비스업', 'JPY', '日本郵政'),
  ('6273', 'ＳＭＣ', 'JP', 'TSE', '기계', 'JPY', 'ＳＭＣ'),
  ('6301', '小松製作所', 'JP', 'TSE', '기계', 'JPY', '小松製作所'),
  ('6326', 'クボタ', 'JP', 'TSE', '기계', 'JPY', 'クボタ'),
  ('6367', 'ダイキン工業', 'JP', 'TSE', '기계', 'JPY', 'ダイキン工業'),
  ('6701', '日本電気', 'JP', 'TSE', '전기기기', 'JPY', '日本電気'),
  ('6702', '富士通', 'JP', 'TSE', '전기기기', 'JPY', '富士通'),
  ('6723', 'ルネサスエレクトロニクス', 'JP', 'TSE', '전기기기', 'JPY', 'ルネサスエレクトロニクス'),
  ('6762', 'ＴＤＫ', 'JP', 'TSE', '전기기기', 'JPY', 'ＴＤＫ'),
  ('6902', 'デンソー', 'JP', 'TSE', '운송장비', 'JPY', 'デンソー'),
  ('6920', 'レーザーテック', 'JP', 'TSE', '전기기기', 'JPY', 'レーザーテック'),
  ('6954', 'ファナック', 'JP', 'TSE', '전기기기', 'JPY', 'ファナック'),
  ('6971', '京セラ', 'JP', 'TSE', '전기기기', 'JPY', '京セラ'),
  ('7013', 'ＩＨＩ', 'JP', 'TSE', '기계', 'JPY', 'ＩＨＩ'),
  ('7182', 'ゆうちょ銀行', 'JP', 'TSE', '은행업', 'JPY', 'ゆうちょ銀行'),
  ('7267', '本田技研工業', 'JP', 'TSE', '운송장비', 'JPY', '本田技研工業'),
  ('7269', 'スズキ', 'JP', 'TSE', '운송장비', 'JPY', 'スズキ'),
  ('7309', 'シマノ', 'JP', 'TSE', '운송장비', 'JPY', 'シマノ'),
  ('7733', 'オリンパス', 'JP', 'TSE', '정밀기기', 'JPY', 'オリンパス'),
  ('7751', 'キヤノン', 'JP', 'TSE', '전기기기', 'JPY', 'キヤノン'),
  ('7832', 'バンダイナムコホールディングス', 'JP', 'TSE', '기타 제품', 'JPY', 'バンダイナムコホールディングス'),
  ('7936', 'アシックス', 'JP', 'TSE', '기타 제품', 'JPY', 'アシックス'),
  ('8002', '丸紅', 'JP', 'TSE', '도매업', 'JPY', '丸紅'),
  ('8015', '豊田通商', 'JP', 'TSE', '도매업', 'JPY', '豊田通商'),
  ('8267', 'イオン', 'JP', 'TSE', '소매업', 'JPY', 'イオン'),
  ('8308', 'りそなホールディングス', 'JP', 'TSE', '은행업', 'JPY', 'りそなホールディングス'),
  ('8309', '三井住友トラストグループ', 'JP', 'TSE', '은행업', 'JPY', '三井住友トラストグループ'),
  ('8591', 'オリックス', 'JP', 'TSE', '기타 금융업', 'JPY', 'オリックス'),
  ('8604', '野村ホールディングス', 'JP', 'TSE', '증권·상품선물업', 'JPY', '野村ホールディングス'),
  ('8630', 'ＳＯＭＰＯホールディングス', 'JP', 'TSE', '보험업', 'JPY', 'ＳＯＭＰＯホールディングス'),
  ('8697', '日本取引所グループ', 'JP', 'TSE', '기타 금융업', 'JPY', '日本取引所グループ'),
  ('8725', 'ＭＳ＆ＡＤインシュアランスグループホールディングス', 'JP', 'TSE', '보험업', 'JPY', 'ＭＳ＆ＡＤインシュアランスグループホールディングス'),
  ('8750', '第一ライフグループ', 'JP', 'TSE', '보험업', 'JPY', '第一ライフグループ'),
  ('8801', '三井不動産', 'JP', 'TSE', '부동산업', 'JPY', '三井不動産'),
  ('8802', '三菱地所', 'JP', 'TSE', '부동산업', 'JPY', '三菱地所'),
  ('8830', '住友不動産', 'JP', 'TSE', '부동산업', 'JPY', '住友不動産'),
  ('9020', '東日本旅客鉄道', 'JP', 'TSE', '육상운송업', 'JPY', '東日本旅客鉄道'),
  ('9022', '東海旅客鉄道', 'JP', 'TSE', '육상운송업', 'JPY', '東海旅客鉄道'),
  ('9101', '日本郵船', 'JP', 'TSE', '해운업', 'JPY', '日本郵船'),
  ('9104', '商船三井', 'JP', 'TSE', '해운업', 'JPY', '商船三井'),
  ('9202', 'ＡＮＡホールディングス', 'JP', 'TSE', '항공운송업', 'JPY', 'ＡＮＡホールディングス'),
  ('9735', 'セコム', 'JP', 'TSE', '서비스업', 'JPY', 'セコム');

START TRANSACTION;

-- 기존에 같은 이름의 회사가 있으면 해당 행을 사용합니다.
INSERT INTO companies (name)
SELECT DISTINCT seed.company_name
FROM stock_seed AS seed
WHERE NOT EXISTS (
  SELECT 1
  FROM companies AS company
  WHERE company.name = seed.company_name
);

-- 같은 이름의 회사가 여러 행이면 이 쿼리에서 ID를 임의로 선택하지 않습니다.
INSERT INTO stocks (company_id, ticker, name, country, market, sector, currency)
SELECT company_match.company_id, seed.ticker, seed.name,
       seed.country, seed.market, seed.sector, seed.currency
FROM stock_seed AS seed
LEFT JOIN (
  SELECT name, MIN(company_id) AS company_id
  FROM companies
  GROUP BY name
  HAVING COUNT(*) = 1
) AS company_match ON company_match.name = seed.company_name
ON DUPLICATE KEY UPDATE
  company_id = COALESCE(stocks.company_id, company_match.company_id),
  name = seed.name,
  sector = seed.sector,
  currency = seed.currency;

COMMIT;

SELECT seed.country, COUNT(*) AS imported_stocks,
       COUNT(stock.company_id) AS linked_stocks,
       COUNT(DISTINCT stock.company_id) AS linked_companies
FROM stock_seed AS seed
JOIN stocks AS stock
  ON stock.country = seed.country
 AND stock.market = seed.market
 AND stock.ticker = seed.ticker
GROUP BY seed.country
ORDER BY seed.country;

DROP TEMPORARY TABLE stock_seed;

-- 종목명은 화면 표시용 한국어 통용 표기입니다.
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
