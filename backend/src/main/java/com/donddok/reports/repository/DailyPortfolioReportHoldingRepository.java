package com.donddok.reports.repository;

import com.donddok.reports.entity.DailyPortfolioReportHoldingEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DailyPortfolioReportHoldingRepository extends JpaRepository<DailyPortfolioReportHoldingEntity, Long> {

    List<DailyPortfolioReportHoldingEntity> findByPortfolioReportIdOrderByWeightPercentDesc(Long portfolioReportId);
}
