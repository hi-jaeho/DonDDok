package com.donddok.reports.repository;

import com.donddok.reports.entity.DailyMarketReportEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface DailyMarketReportRepository extends JpaRepository<DailyMarketReportEntity, Long> {

    Optional<DailyMarketReportEntity> findByReportDateAndPublishedAtLessThanEqual(
            LocalDate reportDate,
            LocalDateTime now
    );

    Optional<DailyMarketReportEntity> findTopByPublishedAtLessThanEqualOrderByReportDateDesc(
            LocalDateTime now
    );

    List<DailyMarketReportEntity> findByReportDateBetweenAndPublishedAtLessThanEqualOrderByReportDateAsc(
            LocalDate startDate,
            LocalDate endDate,
            LocalDateTime now
    );
}
