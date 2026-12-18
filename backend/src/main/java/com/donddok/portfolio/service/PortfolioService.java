package com.donddok.portfolio.service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.donddok.portfolio.dto.HoldingCreateRequest;
import com.donddok.portfolio.dto.HoldingResponse;
import com.donddok.portfolio.dto.PortfolioCreateRequest;
import com.donddok.portfolio.dto.PortfolioResponse;
import com.donddok.portfolio.entity.Portfolio;
import com.donddok.portfolio.entity.PortfolioHolding;
import com.donddok.portfolio.exception.PortfolioException;
import com.donddok.portfolio.repository.PortfolioHoldingRepository;
import com.donddok.portfolio.repository.PortfolioRepository;

// 포트폴리오 생성 및 조회 담당
@Service
public class PortfolioService {

    // 1. DB 조회 및 저장에 사용할 Repository와 Service
    private final PortfolioRepository portfolioRepository;
    private final PortfolioHoldingRepository holdingRepository;
    private final PortfolioHoldingService holdingService;

    // 2. 생성자를 통해 Repository와 Service 연결
    public PortfolioService(
            PortfolioRepository portfolioRepository,
            PortfolioHoldingRepository holdingRepository,
            PortfolioHoldingService holdingService) {

        this.portfolioRepository = portfolioRepository;
        this.holdingRepository = holdingRepository;
        this.holdingService = holdingService;
    }

    // 3. 포트폴리오 등록 여부 확인
    // 해당 사용자의 삭제되지 않은 포트폴리오 존재 여부 확인
    public boolean hasPortfolio(Long userId) {
        return portfolioRepository.existsByUserIdAndDeletedFalse(userId);
    }

    // 3-1. 보유 종목 존재 여부 확인
    public boolean hasHoldings(Long portfolioId) {
        return holdingRepository.existsByPortfolioIdAndDeletedFalse(portfolioId);
    }

    // 4. 포트폴리오 기본 정보 유효성 검증
    private void validatePortfolio(PortfolioCreateRequest request) {

        // 포트폴리오 이름 필수 입력 및 공백 확인
        if (request.portfolioName() == null ||
                request.portfolioName().isBlank()) {
            throw PortfolioException.invalidInput(
                    "포트폴리오 이름을 입력해주세요.");
        }

        // 포트폴리오 이름 글자 수 제한
        if (request.portfolioName().length() > 100) {
            throw PortfolioException.invalidInput(
                    "포트폴리오 이름은 100자 이내로 입력해주세요.");
        }

        // 투자 목적 메모 글자 수 제한
        if (request.description() != null &&
                request.description().length() > 500) {
            throw PortfolioException.invalidInput(
                    "투자 목적 메모는 500자 이내로 입력해주세요.");
        }

        // 기준 통화 확인 (미입력 시 KRW 적용)
        if (request.baseCurrency() != null &&
                !request.baseCurrency().matches("KRW|USD|JPY")) {
            throw PortfolioException.invalidInput(
                    "지원하지 않는 통화입니다.");
        }

        // 최초 포트폴리오 생성 시 보유 종목 1개 이상 필수
        if (request.holdings() == null || request.holdings().isEmpty()) {
            throw PortfolioException.invalidInput(
                    "보유 종목을 1개 이상 등록해주세요.");
        }
    }

    // 5. 포트폴리오 생성
    @Transactional
    public Portfolio createPortfolio(
            Long userId, PortfolioCreateRequest request) {

        // 5-1. 기존 포트폴리오 등록 여부 확인 (1인 1개 제한)
        if (hasPortfolio(userId)) {
            throw PortfolioException.duplicatePortfolio();
        }

        // 5-2. 포트폴리오 기본 정보 유효성 검증
        validatePortfolio(request);

        // 5-3. 새로운 포트폴리오 객체 생성
        Portfolio portfolio = new Portfolio(
                userId,
                request.portfolioName().trim(),
                request.description(),
                request.baseCurrency()
        );

        // 5-4. DB에 포트폴리오 기본 정보 저장
        Portfolio savedPortfolio = portfolioRepository.save(portfolio);

        // 5-5. 보유 종목 유효성 검증 및 저장
        Set<Long> stockIds = new HashSet<>();

        for (HoldingCreateRequest holding : request.holdings()) {

            // 보유 종목 정보 입력 여부 확인
            if (holding == null) {
                throw PortfolioException.invalidInput(
                        "종목을 선택해주세요.");
            }

            // 실제 종목 존재 여부 및 활성 상태 검증
            holdingService.validateActiveStock(holding.stockId());

            // 동일 종목 중복 등록 방지
            if (!stockIds.add(holding.stockId())) {
                throw PortfolioException.duplicateHolding();
            }

            // 보유 수량 및 평균 매수가 검증
            PortfolioHoldingService.validateHolding(
                    holding.quantity(), holding.avgBuyPrice());

            // 보유 종목 객체 생성
            PortfolioHolding portfolioHolding = new PortfolioHolding(
                    savedPortfolio.getPortfolioId(),
                    holding.stockId(),
                    holding.quantity(),
                    holding.avgBuyPrice()
            );

            // DB에 보유 종목 저장
            holdingRepository.save(portfolioHolding);
        }

        // 5-6. 저장된 포트폴리오 반환
        return savedPortfolio;
    }

    // 6. 사용자 포트폴리오 및 보유 종목 조회
    @Transactional(readOnly = true)
    public PortfolioResponse getPortfolio(Long userId) {

        // 6-1. 사용자의 활성 포트폴리오 조회
        Portfolio portfolio = portfolioRepository
                .findByUserIdAndDeletedFalse(userId)
                .orElse(null);

        // 6-2. 포트폴리오가 없는 경우 미등록 상태 반환
        if (portfolio == null) {
            return new PortfolioResponse(
                    false,
                    false,
                    null,
                    null,
                    null,
                    null,
                    List.of()
            );
        }

        // 6-3. 보유 종목 목록 조회
        List<HoldingResponse> holdings = holdingRepository
                .findHoldingResponsesByPortfolioId(
                        portfolio.getPortfolioId());

        // 6-4. 포트폴리오 기본 정보 및 보유 종목 반환
        return new PortfolioResponse(
                true,
                !holdings.isEmpty(),
                portfolio.getPortfolioId(),
                portfolio.getPortfolioName(),
                portfolio.getDescription(),
                portfolio.getBaseCurrency(),
                holdings
        );
    }
}