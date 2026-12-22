-- 계정 설정(user_settings) 테이블 추가 마이그레이션
-- 기존 DB에 한 번만 실행하세요. 이미 있으면 건너뜁니다.

CREATE TABLE IF NOT EXISTS user_settings (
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
