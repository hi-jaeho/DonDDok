package com.donddok.portfolio.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// 포트폴리오에 담긴 보유 종목 정보를 관리하는 Entity
@Entity
@Table(name = "portfolio_holdings")
public class PortfolioHolding {

    // 1. 보유 종목 고유 ID
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "holding_id")
    private Long holdingId;

    // 2. 포트폴리오 및 종목 연결 정보
    @Column(name = "portfolio_id", nullable = false)
    private Long portfolioId;

    @Column(name = "stock_id", nullable = false)
    private Long stockId;

    // 3. 보유 종목 매입 정보

    // 사용자가 입력한 보유 수량
    @Column(name = "quantity", nullable = false, precision = 18, scale = 4)
    private BigDecimal quantity;

    // 사용자가 입력한 평균 매입 단가
    @Column(name = "avg_buy_price", nullable = false, precision = 18, scale = 4)
    private BigDecimal avgBuyPrice;

    // 4. 삭제 관련 정보

    // 보유 종목 삭제 여부 (false: 정상, true: 삭제)
    @Column(name = "is_deleted", nullable = false)
    private boolean deleted = false;

    // 보유 종목 삭제 일시
    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    // 5. 생성 및 수정 일시

    // 보유 종목 최초 등록 일시 (DB에서 자동 관리)
    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    // 보유 종목 마지막 수정 일시 (DB에서 자동 관리)
    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    // 6. 생성자

    // JPA가 DB 데이터를 객체로 만들 때 사용하는 기본 생성자
    protected PortfolioHolding() {
    }

    // 새로운 보유 종목을 등록할 때 사용하는 생성자
    public PortfolioHolding(Long portfolioId, Long stockId,
                            BigDecimal quantity, BigDecimal avgBuyPrice) {
        this.portfolioId = portfolioId;
        this.stockId = stockId;
        this.quantity = quantity;
        this.avgBuyPrice = avgBuyPrice;
    }
    // 7. 보유 종목 관리 기능

    // 보유 수량 및 평균 매입 단가 수정
    public void update(BigDecimal quantity, BigDecimal avgBuyPrice) {
        this.quantity = quantity;
        this.avgBuyPrice = avgBuyPrice;
    }

    // 보유 종목 논리 삭제
    public void delete() {
        this.deleted = true;
        this.deletedAt = LocalDateTime.now();
    }

    // 삭제했던 종목을 다시 등록할 때 기존 데이터 복구
    public void restore(BigDecimal quantity, BigDecimal avgBuyPrice) {
        this.deleted = false;
        this.deletedAt = null;
        this.quantity = quantity;
        this.avgBuyPrice = avgBuyPrice;
    }   

    // 8. Getter 메서드

    // 보유 종목 고유 ID 조회
    public Long getHoldingId() {
        return holdingId;
    }

    // 포트폴리오 ID 조회
    public Long getPortfolioId() {
        return portfolioId;
    }

    // 종목 ID 조회
    public Long getStockId() {
        return stockId;
    }

    // 보유 수량 조회
    public BigDecimal getQuantity() {
        return quantity;
    }

    // 평균 매입 단가 조회
    public BigDecimal getAvgBuyPrice() {
        return avgBuyPrice;
    }

    // 삭제 여부 조회
    public boolean isDeleted() {
        return deleted;
    }

    // 삭제 일시 조회
    public LocalDateTime getDeletedAt() {
        return deletedAt;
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