package com.donddok.reports.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "daily_portfolio_report_holdings")
public class DailyPortfolioReportHoldingEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "snapshot_holding_id")
    private Long snapshotHoldingId;

    @Column(name = "portfolio_report_id", nullable = false)
    private Long portfolioReportId;

    @Column(name = "stock_id", nullable = false)
    private Long stockId;

    @Column(name = "quantity", nullable = false, precision = 18, scale = 4)
    private BigDecimal quantity;

    @Column(name = "avg_buy_price", nullable = false, precision = 18, scale = 4)
    private BigDecimal avgBuyPrice;

    @Column(name = "reference_price", precision = 18, scale = 4)
    private BigDecimal referencePrice;

    @Column(name = "market_value_at_generation", precision = 20, scale = 4)
    private BigDecimal marketValueAtGeneration;

    @Column(name = "weight_percent", precision = 8, scale = 4)
    private BigDecimal weightPercent;

    @Column(name = "captured_at", nullable = false)
    private LocalDateTime capturedAt;

    public Long getSnapshotHoldingId() { return snapshotHoldingId; }
    public Long getPortfolioReportId() { return portfolioReportId; }
    public Long getStockId() { return stockId; }
    public BigDecimal getQuantity() { return quantity; }
    public BigDecimal getAvgBuyPrice() { return avgBuyPrice; }
    public BigDecimal getReferencePrice() { return referencePrice; }
    public BigDecimal getMarketValueAtGeneration() { return marketValueAtGeneration; }
    public BigDecimal getWeightPercent() { return weightPercent; }
    public LocalDateTime getCapturedAt() { return capturedAt; }
}
