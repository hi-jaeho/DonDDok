# Donddok (돈똑) — SQL DDL (MySQL 8.0)

`docs/ERD.md`의 16개 테이블을 기준으로 작성한 MySQL 8.0용 물리 스키마(DDL)입니다.  
모든 테이블은 `utf8mb4` 문자셋과 `InnoDB` 스토리지 엔진을 기준으로 합니다.

```sql
CREATE DATABASE IF NOT EXISTS donddok
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE donddok;

-- =========================================================
-- A. 회원 및 계정 설정
-- =========================================================

CREATE TABLE users (
  user_id              BIGINT       NOT NULL AUTO_INCREMENT,
  email                VARCHAR(255) NOT NULL,
  password_hash        VARCHAR(255) NOT NULL,
  nickname             VARCHAR(50)  NOT NULL,
  investment_style     VARCHAR(30)  NULL,
  report_alert_enabled BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uk_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- B. 대시보드 · 시황 지표
-- =========================================================

CREATE TABLE market_indices (
  index_id      BIGINT        NOT NULL AUTO_INCREMENT,
  index_code    VARCHAR(20)   NOT NULL,
  index_name    VARCHAR(60)   NOT NULL,
  current_value DECIMAL(18,2) NOT NULL,
  change_value  DECIMAL(18,2) NOT NULL,
  change_rate   DECIMAL(6,2)  NOT NULL,
  unit          VARCHAR(10)   NOT NULL,
  base_at       DATETIME      NOT NULL,
  PRIMARY KEY (index_id),
  UNIQUE KEY uk_market_indices_code (index_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- C. 종목 · 재무 · AI 공시 분석 · 기업 관계
-- =========================================================

CREATE TABLE stocks (
  stock_id      BIGINT        NOT NULL AUTO_INCREMENT,
  ticker        VARCHAR(20)   NOT NULL,
  name          VARCHAR(100)  NOT NULL,
  country       VARCHAR(10)   NOT NULL,
  market        VARCHAR(20)   NOT NULL,
  sector        VARCHAR(60)   NOT NULL,
  currency      VARCHAR(10)   NOT NULL,
  current_price DECIMAL(18,4) NOT NULL,
  change_rate   DECIMAL(6,2)  NOT NULL,
  market_cap    BIGINT        NOT NULL,
  per           DECIMAL(8,2)  NULL,
  pbr           DECIMAL(8,2)  NULL,
  updated_at    DATETIME      NOT NULL,
  PRIMARY KEY (stock_id),
  UNIQUE KEY uk_stocks_market_ticker (market, ticker),
  KEY idx_stocks_name (name),
  KEY idx_stocks_country_market (country, market),
  KEY idx_stocks_market_cap (market_cap DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE watchlist_items (
  user_id    BIGINT   NOT NULL,
  stock_id   BIGINT   NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, stock_id),
  CONSTRAINT fk_watchlist_user  FOREIGN KEY (user_id)  REFERENCES users (user_id)  ON DELETE CASCADE,
  CONSTRAINT fk_watchlist_stock FOREIGN KEY (stock_id) REFERENCES stocks (stock_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stock_financials (
  financial_id     BIGINT       NOT NULL AUTO_INCREMENT,
  stock_id         BIGINT       NOT NULL,
  fiscal_period    VARCHAR(20)  NOT NULL,
  revenue          BIGINT       NOT NULL,
  operating_profit BIGINT       NOT NULL,
  net_income       BIGINT       NOT NULL,
  operating_margin DECIMAL(6,2) NULL,
  roe              DECIMAL(6,2) NULL,
  debt_ratio       DECIMAL(6,2) NULL,
  disclosed_at     DATE         NOT NULL,
  PRIMARY KEY (financial_id),
  UNIQUE KEY uk_stock_financials_period (stock_id, fiscal_period),
  CONSTRAINT fk_financials_stock FOREIGN KEY (stock_id) REFERENCES stocks (stock_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ai_stock_analyses (
  analysis_id        BIGINT      NOT NULL AUTO_INCREMENT,
  stock_id           BIGINT      NOT NULL,
  disclosure_quarter VARCHAR(20) NOT NULL,
  disclosure_source  VARCHAR(50) NOT NULL,
  disclosed_at       DATE        NOT NULL,
  summary            TEXT        NOT NULL,
  strengths          TEXT        NOT NULL,
  risks              TEXT        NOT NULL,
  checkpoints        TEXT        NULL,
  created_at         DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (analysis_id),
  KEY idx_ai_analyses_stock_disclosed (stock_id, disclosed_at DESC),
  CONSTRAINT fk_ai_analyses_stock FOREIGN KEY (stock_id) REFERENCES stocks (stock_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE company_relations (
  relation_id         BIGINT       NOT NULL AUTO_INCREMENT,
  source_stock_id     BIGINT       NOT NULL,
  target_stock_id     BIGINT       NULL,
  target_company_name VARCHAR(100) NOT NULL,
  relation_type       VARCHAR(20)  NOT NULL,
  deal_item           VARCHAR(100) NOT NULL,
  share_or_weight     VARCHAR(40)  NULL,
  is_disclosed        BOOLEAN      NOT NULL DEFAULT TRUE,
  ai_summary          TEXT         NULL,
  disclosure_url      VARCHAR(500) NULL,
  PRIMARY KEY (relation_id),
  KEY idx_company_relations_source_type (source_stock_id, relation_type),
  CONSTRAINT fk_relations_source FOREIGN KEY (source_stock_id) REFERENCES stocks (stock_id) ON DELETE CASCADE,
  CONSTRAINT fk_relations_target FOREIGN KEY (target_stock_id) REFERENCES stocks (stock_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- D. 포트폴리오 (계정당 1개 제한)
-- =========================================================

CREATE TABLE portfolios (
  portfolio_id  BIGINT       NOT NULL AUTO_INCREMENT,
  user_id       BIGINT       NOT NULL,
  name          VARCHAR(80)  NOT NULL,
  description   VARCHAR(255) NULL,
  base_currency VARCHAR(10)  NOT NULL DEFAULT 'KRW',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (portfolio_id),
  UNIQUE KEY uk_portfolios_user (user_id),
  CONSTRAINT fk_portfolios_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE portfolio_holdings (
  holding_id    BIGINT        NOT NULL AUTO_INCREMENT,
  portfolio_id  BIGINT        NOT NULL,
  stock_id      BIGINT        NOT NULL,
  quantity      DECIMAL(18,4) NOT NULL,
  avg_buy_price DECIMAL(18,4) NOT NULL,
  purchased_at  DATE          NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (holding_id),
  UNIQUE KEY uk_holdings_portfolio_stock (portfolio_id, stock_id),
  CONSTRAINT fk_holdings_portfolio FOREIGN KEY (portfolio_id) REFERENCES portfolios (portfolio_id) ON DELETE CASCADE,
  CONSTRAINT fk_holdings_stock     FOREIGN KEY (stock_id)     REFERENCES stocks (stock_id)         ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- E. 데일리 & 오디오 리포트
-- =========================================================

CREATE TABLE daily_reports (
  report_id          BIGINT       NOT NULL AUTO_INCREMENT,
  report_date        DATE         NOT NULL,
  is_weekday_report  BOOLEAN      NOT NULL DEFAULT TRUE,
  published_at       DATETIME     NOT NULL,
  title              VARCHAR(200) NOT NULL,
  market_summary     TEXT         NOT NULL,
  macro_highlights   TEXT         NULL,
  audio_title        VARCHAR(150) NULL,
  audio_url          VARCHAR(500) NULL,
  audio_duration_sec INT          NULL,
  source_label       VARCHAR(120) NULL,
  created_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (report_id),
  UNIQUE KEY uk_daily_reports_date (report_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE daily_report_portfolio_summaries (
  summary_id           BIGINT   NOT NULL AUTO_INCREMENT,
  report_id            BIGINT   NOT NULL,
  portfolio_id         BIGINT   NOT NULL,
  personalized_summary TEXT     NOT NULL,
  impact_analysis      TEXT     NOT NULL,
  action_items         TEXT     NULL,
  created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (summary_id),
  UNIQUE KEY uk_dr_portfolio (report_id, portfolio_id),
  CONSTRAINT fk_dr_summary_report    FOREIGN KEY (report_id)    REFERENCES daily_reports (report_id)   ON DELETE CASCADE,
  CONSTRAINT fk_dr_summary_portfolio FOREIGN KEY (portfolio_id) REFERENCES portfolios (portfolio_id)   ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- F. AI 투자 챗봇
-- =========================================================

CREATE TABLE chat_sessions (
  session_id BIGINT       NOT NULL AUTO_INCREMENT,
  user_id    BIGINT       NOT NULL,
  title      VARCHAR(120) NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id),
  KEY idx_chat_sessions_user_created (user_id, created_at DESC),
  CONSTRAINT fk_chat_sessions_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE chat_messages (
  message_id          BIGINT      NOT NULL AUTO_INCREMENT,
  session_id          BIGINT      NOT NULL,
  role                VARCHAR(20) NOT NULL,
  content             TEXT        NOT NULL,
  referenced_stock_id BIGINT      NULL,
  created_at          DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (message_id),
  KEY idx_chat_messages_session_created (session_id, created_at ASC),
  CONSTRAINT fk_chat_messages_session FOREIGN KEY (session_id)          REFERENCES chat_sessions (session_id) ON DELETE CASCADE,
  CONSTRAINT fk_chat_messages_stock   FOREIGN KEY (referenced_stock_id) REFERENCES stocks (stock_id)          ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================================================
-- G. 투자 커뮤니티
-- =========================================================

CREATE TABLE community_posts (
  post_id        BIGINT       NOT NULL AUTO_INCREMENT,
  user_id        BIGINT       NOT NULL,
  category       VARCHAR(20)  NOT NULL,
  title          VARCHAR(200) NOT NULL,
  content        TEXT         NOT NULL,
  view_count     INT          NOT NULL DEFAULT 0,
  like_count     INT          NOT NULL DEFAULT 0,
  is_recommended BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id),
  KEY idx_posts_category_created (category, created_at DESC),
  KEY idx_posts_recommended_likes (is_recommended, like_count DESC),
  CONSTRAINT fk_posts_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE post_stock_tags (
  post_id  BIGINT NOT NULL,
  stock_id BIGINT NOT NULL,
  PRIMARY KEY (post_id, stock_id),
  CONSTRAINT fk_post_tags_post  FOREIGN KEY (post_id)  REFERENCES community_posts (post_id) ON DELETE CASCADE,
  CONSTRAINT fk_post_tags_stock FOREIGN KEY (stock_id) REFERENCES stocks (stock_id)          ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE post_portfolio_snapshots (
  snapshot_id       BIGINT        NOT NULL AUTO_INCREMENT,
  post_id           BIGINT        NOT NULL,
  portfolio_id      BIGINT        NULL,
  privacy_scope     VARCHAR(20)   NOT NULL,
  total_return_rate DECIMAL(7,2)  NULL,
  total_value       DECIMAL(18,2) NULL,
  holdings_snapshot JSON          NOT NULL,
  captured_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (snapshot_id),
  UNIQUE KEY uk_post_snapshot_post (post_id),
  CONSTRAINT fk_post_snapshot_post      FOREIGN KEY (post_id)      REFERENCES community_posts (post_id) ON DELETE CASCADE,
  CONSTRAINT fk_post_snapshot_portfolio FOREIGN KEY (portfolio_id) REFERENCES portfolios (portfolio_id)   ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE post_likes (
  post_id    BIGINT   NOT NULL,
  user_id    BIGINT   NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id, user_id),
  CONSTRAINT fk_post_likes_post FOREIGN KEY (post_id) REFERENCES community_posts (post_id) ON DELETE CASCADE,
  CONSTRAINT fk_post_likes_user FOREIGN KEY (user_id) REFERENCES users (user_id)           ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE post_comments (
  comment_id BIGINT   NOT NULL AUTO_INCREMENT,
  post_id    BIGINT   NOT NULL,
  user_id    BIGINT   NOT NULL,
  content    TEXT     NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (comment_id),
  KEY idx_post_comments_post_created (post_id, created_at ASC),
  CONSTRAINT fk_post_comments_post FOREIGN KEY (post_id) REFERENCES community_posts (post_id) ON DELETE CASCADE,
  CONSTRAINT fk_post_comments_user FOREIGN KEY (user_id) REFERENCES users (user_id)           ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```
