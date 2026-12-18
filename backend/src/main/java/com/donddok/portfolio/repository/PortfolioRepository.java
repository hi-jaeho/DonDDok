package com.donddok.portfolio.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.donddok.portfolio.entity.Portfolio;

// 포트폴리오 기본 정보의 DB 조회 및 저장을 담당
public interface PortfolioRepository extends JpaRepository<Portfolio, Long> {

// 해당 사용자의 삭제되지 않은 포트폴리오 존재 여부 확인
boolean existsByUserIdAndDeletedFalse(Long userId);

// 해당 사용자의 삭제되지 않은 포트폴리오 기본 정보 조회
Optional<Portfolio> findByUserIdAndDeletedFalse(Long userId);
}