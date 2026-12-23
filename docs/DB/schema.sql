-- Donddok MySQL 8.0 | 신규 설치용 | 총 24개 테이블
CREATE DATABASE IF NOT EXISTS donddok
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE donddok;

CREATE USER 'DON'@'localhost' IDENTIFIED BY '1234';
GRANT ALL PRIVILEGES ON DonDDok.* TO 'DON'@'localhost';

CREATE TABLE users (
  user_id BIGINT NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  report_notification_enabled TINYINT(1) NOT NULL DEFAULT 0
    COMMENT '데일리 리포트 알림 수신 여부',
  stock_notification_enabled TINYINT(1) NOT NULL DEFAULT 0
    COMMENT '보유 종목 공시 및 급등락 알림 수신 여부',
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

CREATE TABLE user_settings (
  setting_id BIGINT NOT NULL AUTO_INCREMENT,
  user_id BIGINT NOT NULL,
  push_enabled TINYINT(1) NOT NULL DEFAULT 1
    COMMENT '전체 알림 수신 여부',
  community_alert_enabled TINYINT(1) NOT NULL DEFAULT 1
    COMMENT '커뮤니티 알림 수신 여부',
  portfolio_alert_enabled TINYINT(1) NOT NULL DEFAULT 1
    COMMENT '포트폴리오·종목 알림 수신 여부',
  sound_enabled TINYINT(1) NOT NULL DEFAULT 1
    COMMENT '알림·효과음 오디오 사용 여부',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_id),
  UNIQUE KEY uk_user_settings_user (user_id),
  CONSTRAINT fk_user_settings_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON DELETE CASCADE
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
  audio_title VARCHAR(150) NULL,
  audio_url VARCHAR(500) NULL,
  audio_duration_sec INT NULL,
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

CREATE TABLE comment_likes (
  id BIGINT NOT NULL AUTO_INCREMENT,
  comment_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_comment_likes_comment_user (comment_id, user_id),
  CONSTRAINT fk_comment_likes_comment FOREIGN KEY (comment_id) REFERENCES post_comments (comment_id),
  CONSTRAINT fk_comment_likes_user FOREIGN KEY (user_id) REFERENCES users (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE notification_logs (
  log_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  notification_type VARCHAR(30) NOT NULL COMMENT 'DAILY_REPORT 또는 STOCK_ALERT',
  status VARCHAR(10) NOT NULL COMMENT 'SENT 또는 FAILED',
  sent_at DATETIME NOT NULL,
  error_message VARCHAR(500) NULL,
  INDEX idx_user_type_sent (user_id, notification_type, sent_at),
  CONSTRAINT fk_notification_logs_user
    FOREIGN KEY (user_id) REFERENCES users (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 개발 DB 전용. 기존 DB에서는 아래 SET과 INSERT만 따로 실행할 수 있다.
-- 개발 계정이 필요하면 다음 SET 앞의 주석을 제거한다.
-- SET @seed_dev_account = 1;
-- 로그인: review-dev@example.test / DonddokDev123!

SET @seed_dev_account = 1;

INSERT INTO users (email, password_hash, nickname)
SELECT 'review-dev@example.test', '{bcrypt}$2a$10$Fce3KJe1gXkrFs.3xEmPIeOWzDR9HJPRAI3ylYG.e642ykgL/ETCS', '리뷰개발계정'
WHERE COALESCE(@seed_dev_account, 0) = 1
  AND NOT EXISTS (
    SELECT 1 FROM users WHERE active_email = 'review-dev@example.test'
  );
