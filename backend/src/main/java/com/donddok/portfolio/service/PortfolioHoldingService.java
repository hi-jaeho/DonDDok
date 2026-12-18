package com.donddok.portfolio.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.donddok.portfolio.dto.HoldingCreateRequest;
import com.donddok.portfolio.dto.HoldingUpdateRequest;
import com.donddok.portfolio.dto.SearchableStockResponse;
import com.donddok.portfolio.entity.Portfolio;
import com.donddok.portfolio.entity.PortfolioHolding;
import com.donddok.portfolio.exception.PortfolioException;
import com.donddok.portfolio.repository.PortfolioHoldingRepository;
import com.donddok.portfolio.repository.PortfolioRepository;

// 보유 종목 추가, 수정, 삭제 및 검색 담당
@Service
public class PortfolioHoldingService {

    // 1. DB 조회 및 저장에 사용할 Repository
    private final PortfolioRepository portfolioRepository;
    private final PortfolioHoldingRepository holdingRepository;

    // 2. 생성자를 통해 Repository 연결
    public PortfolioHoldingService(
            PortfolioRepository portfolioRepository,
            PortfolioHoldingRepository holdingRepository) {

        this.portfolioRepository = portfolioRepository;
        this.holdingRepository = holdingRepository;
    }

    // 3. 사용자의 활성 포트폴리오 조회
    private Portfolio findPortfolio(Long userId) {

        return portfolioRepository.findByUserIdAndDeletedFalse(userId)
                .orElseThrow(PortfolioException::portfolioNotFound);
    }

    // 4. 본인의 포트폴리오에 속한 보유 종목 조회
    // 보유 종목 수정 및 삭제 시 공통 사용
    private PortfolioHolding findHolding(
            Long holdingId, Long portfolioId) {

        return holdingRepository
                .findByHoldingIdAndPortfolioIdAndDeletedFalse(
                        holdingId, portfolioId)
                .orElseThrow(PortfolioException::holdingNotFound);
    }

    // 5. 보유 수량 및 평균 매수가 유효성 검증
    // 포트폴리오 최초 등록, 보유 종목 추가 및 수정 시 공통 사용
    static void validateHolding(
            BigDecimal quantity, BigDecimal avgBuyPrice) {

        // 5-1. 보유 수량 필수 입력 및 1주 이상 확인
        if (quantity == null ||
                quantity.compareTo(BigDecimal.ONE) < 0) {

            throw PortfolioException.invalidInput(
                    "보유 수량은 1주 이상이어야 합니다.");
        }

        // 5-2. 보유 수량 정수 여부 확인
        // 소수점 뒤의 불필요한 0을 제거한 후 소수 부분 확인
        if (quantity.stripTrailingZeros().scale() > 0) {

            throw PortfolioException.invalidInput(
                    "보유 수량은 정수만 입력 가능합니다.");
        }

        // 5-3. 보유 수량 최대 자릿수 확인
        // MySQL DECIMAL(18,4) 기준 정수 최대 14자리 허용
        if (quantity.compareTo(
                new BigDecimal("100000000000000")) >= 0) {

            throw PortfolioException.invalidInput(
                    "보유 수량은 최대 14자리까지 입력 가능합니다.");
        }

        // 5-4. 평균 매수가 필수 입력 및 0 초과 확인
        if (avgBuyPrice == null ||
                avgBuyPrice.compareTo(BigDecimal.ZERO) <= 0) {

            throw PortfolioException.invalidInput(
                    "평균 매수가는 0보다 커야 합니다.");
        }

        // 5-5. 평균 매수가 자릿수 검증
        // 정수 최대 14자리, 소수점 이하 최대 4자리 허용
        if (avgBuyPrice.scale() > 4 ||
                avgBuyPrice.precision() - avgBuyPrice.scale() > 14) {

            throw PortfolioException.invalidInput(
                    "평균 매수가는 정수 14자리, 소수점 이하 4자리까지 입력 가능합니다.");
        }
    }

    // 6. 종목 존재 여부 및 활성 상태 검증
    public void validateActiveStock(Long stockId) {

        // 종목 ID 입력 여부 확인
        if (stockId == null) {
            throw PortfolioException.invalidInput(
                    "종목을 선택해주세요.");
        }

        // 실제 DB에 존재하는 활성 종목인지 확인
        if (holdingRepository.countActiveStockById(stockId) == 0) {
            throw PortfolioException.invalidStock();
        }
    }

    // 7. 보유 종목 추가 및 삭제 종목 복구
    @Transactional
    public PortfolioHolding addHolding(
            Long userId, HoldingCreateRequest request) {

        // 7-1. 사용자의 포트폴리오 조회
        Portfolio portfolio = findPortfolio(userId);

        // 7-2. 종목 존재 여부 및 활성 상태 검증
        validateActiveStock(request.stockId());

        // 7-3. 보유 수량 및 평균 매수가 검증
        validateHolding(request.quantity(), request.avgBuyPrice());

        // 7-4. 기존 종목 등록 기록 조회 (삭제된 종목 포함)
        PortfolioHolding holding = holdingRepository
                .findByPortfolioIdAndStockId(
                        portfolio.getPortfolioId(), request.stockId())
                .orElse(null);

        // 7-5. 기존 등록 기록이 있는 경우
        if (holding != null) {

            // 현재 보유 중인 종목이면 중복 등록 제한
            if (!holding.isDeleted()) {
                throw PortfolioException.duplicateHolding();
            }

            // 삭제했던 종목이면 새로운 입력값으로 복구
            holding.restore(request.quantity(), request.avgBuyPrice());

            return holding;
        }

        // 7-6. 최초 등록하는 종목이면 새로 생성
        PortfolioHolding newHolding = new PortfolioHolding(
                portfolio.getPortfolioId(),
                request.stockId(),
                request.quantity(),
                request.avgBuyPrice()
        );

        // 7-7. DB에 보유 종목 저장
        return holdingRepository.save(newHolding);
    }

    // 8. 보유 종목 수정
    @Transactional
    public PortfolioHolding updateHolding(
            Long userId, Long holdingId, HoldingUpdateRequest request) {

        // 8-1. 사용자의 포트폴리오 조회
        Portfolio portfolio = findPortfolio(userId);

        // 8-2. 수정할 보유 종목 조회
        PortfolioHolding holding = findHolding(
                holdingId, portfolio.getPortfolioId());

        // 8-3. 수정할 보유 수량 및 평균 매수가 검증
        validateHolding(request.quantity(), request.avgBuyPrice());

        // 8-4. 보유 수량 및 평균 매수가 수정
        holding.update(request.quantity(), request.avgBuyPrice());

        return holding;
    }

    // 9. 보유 종목 삭제
    @Transactional
    public void deleteHolding(Long userId, Long holdingId) {

        // 9-1. 사용자의 포트폴리오 조회
        Portfolio portfolio = findPortfolio(userId);

        // 9-2. 삭제할 보유 종목 조회
        PortfolioHolding holding = findHolding(
                holdingId, portfolio.getPortfolioId());

        // 9-3. 보유 종목 소프트 삭제
        holding.delete();
    }

    // 10. 포트폴리오에 추가 가능한 종목 검색
    @Transactional(readOnly = true)
    public List<SearchableStockResponse> searchAvailableStocks(
            Long userId, String keyword) {

        // 10-1. 사용자의 포트폴리오 조회
        Portfolio portfolio = findPortfolio(userId);

        // 10-2. 검색어가 없거나 공백이면 빈 목록 반환
        if (keyword == null || keyword.isBlank()) {
            return List.of();
        }

        // 10-3. 기존 보유 종목을 제외한 검색 결과 반환
        return holdingRepository.searchAvailableStocks(
                portfolio.getPortfolioId(), keyword.trim());
    }
}