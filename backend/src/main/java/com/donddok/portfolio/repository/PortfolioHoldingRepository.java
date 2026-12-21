package com.donddok.portfolio.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.donddok.portfolio.dto.HoldingResponse;
import com.donddok.portfolio.dto.SearchableStockResponse;
import com.donddok.portfolio.entity.PortfolioHolding;

// 포트폴리오 보유 종목의 DB 조회 및 저장 담당
public interface PortfolioHoldingRepository
        extends JpaRepository<PortfolioHolding, Long> {
                
	// 1. 동일 종목 등록 기록 조회 (삭제된 종목 포함)
    // 기존 보유 종목 중복 등록 방지 및 삭제 종목 복구에 사용
    Optional<PortfolioHolding> findByPortfolioIdAndStockId(
            Long portfolioId, Long stockId);

    // 2. 수정·삭제할 보유 종목 조회 (본인 포트폴리오 내 활성 종목)
    Optional<PortfolioHolding> findByHoldingIdAndPortfolioIdAndDeletedFalse(
            Long holdingId, Long portfolioId);

    // 3. 삭제되지 않은 보유 종목 존재 여부 확인
    boolean existsByPortfolioIdAndDeletedFalse(Long portfolioId);

    // 4. 보유 종목과 종목 기본 정보 통합 조회
    @Query(value = """
            SELECT h.holding_id, h.stock_id, COALESCE(s.name_ko, s.name),
                   s.ticker, s.country, s.market, s.currency,
                   h.quantity, h.avg_buy_price
            FROM portfolio_holdings h
            JOIN stocks s ON h.stock_id = s.stock_id
            WHERE h.portfolio_id = :portfolioId
              AND h.is_deleted = 0
            ORDER BY h.holding_id
            """, nativeQuery = true)
    List<HoldingResponse> findHoldingResponsesByPortfolioId(
            @Param("portfolioId") Long portfolioId);

    // 5. 포트폴리오에 추가 가능한 종목 검색
    // 현재 보유 중인 종목 제외 및 삭제했던 종목 재검색 허용
    @Query(value = """
            SELECT s.stock_id, COALESCE(s.name_ko, s.name),
                   s.ticker, s.country, s.market, s.currency
            FROM stocks s
            WHERE s.is_active = 1
              AND (
                    s.name LIKE CONCAT('%', :keyword, '%')
                 OR s.name_ko LIKE CONCAT('%', :keyword, '%')
                 OR s.ticker LIKE CONCAT('%', :keyword, '%')
              )
              AND NOT EXISTS (
                    SELECT 1
                    FROM portfolio_holdings h
                    WHERE h.portfolio_id = :portfolioId
                      AND h.stock_id = s.stock_id
                      AND h.is_deleted = 0
              )
            ORDER BY COALESCE(s.name_ko, s.name)
            """, nativeQuery = true)
    List<SearchableStockResponse> searchAvailableStocks(
            @Param("portfolioId") Long portfolioId,
            @Param("keyword") String keyword);

	// 6. 실제 등록 가능한 종목인지 확인
	// DB에 존재하면서 활성화된 종목만 조회
	@Query(value = """
			SELECT COUNT(*)
			FROM stocks
			WHERE stock_id = :stockId
			AND is_active = 1
			""", nativeQuery = true)
	long countActiveStockById(
			@Param("stockId") Long stockId);


}