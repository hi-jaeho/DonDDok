

package com.donddok.portfolio.entity;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "portfolios")
public class Portfolio {

    // 1. 기본키 및 사용자 정보
    // 포트폴리오 고유 ID
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "portfolio_id")
    private Long portfolioId;

    // 사용자 ID
    @Column(name = "user_id", nullable = false)
    private Long userId;

    // 2. 포트폴리오 기본 정보
    // 포트폴리오 이름
    @Column(name = "portfolio_name", nullable = false, length = 100)
    private String portfolioName;

    // 투자 목적 메모
    @Column(name = "description", length = 500)
    private String description;

    // 기준 통화
    @Column(name = "base_currency", nullable = false, length = 10)
    private String baseCurrency = "KRW";
    
    // 3. 삭제 및 활성화 관련 정보
    // 삭제 여부 (false: 정상, true: 삭제)
    @Column(name = "is_deleted", nullable = false)
    private boolean deleted = false;

    // 삭제 일시
    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    // 활성 사용자 ID (DB에서 자동 생성)
    @Column(name = "active_user_id", insertable = false, updatable = false)
    private Long activeUserId;

    // 4. 생성 및 수정 일시
    // 생성 일시 (DB에서 자동 관리)
    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    // 수정 일시 (DB에서 자동 관리)
    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    // 5. 생성자
    // JPA가 객체를 생성할 때 사용하는 기본 생성자
    protected Portfolio() {
    }

    // 새로운 포트폴리오를 생성할 때 사용하는 생성자
    public Portfolio(Long userId, String portfolioName,
                 String description, String baseCurrency) {
        this.userId = userId;
        this.portfolioName = portfolioName;
        this.description = description;
        this.baseCurrency = baseCurrency == null ? "KRW" : baseCurrency;
    }

    //6. Getter 메서드
    // 포트폴리오 고유 ID 조회
    public Long getPortfolioId() {
        return portfolioId;
    }

    // 사용자 ID 조회
    public Long getUserId() {
        return userId;
    }

    // 포트폴리오 이름 조회
    public String getPortfolioName() {
        return portfolioName;
    }

    // 투자 목적 메모 조회
    public String getDescription() {
        return description;
    }

    // 기준 통화 조회
    public String getBaseCurrency() {
        return baseCurrency;
    }

    // 삭제 여부 조회
    public boolean isDeleted() {
        return deleted;
    }

    // 삭제 일시 조회
    public LocalDateTime getDeletedAt() {
        return deletedAt;
    }

    // 활성 사용자 ID 조회
    public Long getActiveUserId() {
        return activeUserId;
    }

    // 생성 일시 조회
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    // 수정 일시 조회
    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    
}