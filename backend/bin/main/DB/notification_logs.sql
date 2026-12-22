CREATE TABLE IF NOT EXISTS notification_logs (
    log_id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id           BIGINT       NOT NULL,
    notification_type VARCHAR(30)  NOT NULL COMMENT 'DAILY_REPORT 또는 STOCK_ALERT',
    status            VARCHAR(10)  NOT NULL COMMENT 'SENT 또는 FAILED',
    sent_at           DATETIME     NOT NULL,
    error_message     VARCHAR(500) NULL,
    INDEX idx_user_type_sent (user_id, notification_type, sent_at),
    CONSTRAINT fk_notification_logs_user FOREIGN KEY (user_id) REFERENCES users (user_id)
) ENGINE=InnoDB;
