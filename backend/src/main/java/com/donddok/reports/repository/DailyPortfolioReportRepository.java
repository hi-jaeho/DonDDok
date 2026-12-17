package com.donddok.reports.repository;

import com.donddok.reports.entity.DailyPortfolioReportEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DailyPortfolioReportRepository extends JpaRepository<DailyPortfolioReportEntity, Long> {

    Optional<DailyPortfolioReportEntity> findByMarketReportIdAndPortfolioId(
            Long marketReportId,
            Long portfolioId
    );
}
