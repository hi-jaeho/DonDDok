package com.donddok.portfolio.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.donddok.portfolio.dto.HoldingCreateRequest;
import com.donddok.portfolio.dto.HoldingUpdateRequest;
import com.donddok.portfolio.dto.PortfolioAnalysisRequest;
import com.donddok.portfolio.dto.PortfolioAnalysisResponse;
import com.donddok.portfolio.dto.PortfolioCreateRequest;
import com.donddok.portfolio.dto.PortfolioResponse;
import com.donddok.portfolio.dto.SearchableStockResponse;
import com.donddok.portfolio.exception.PortfolioException;
import com.donddok.portfolio.service.PortfolioAnalysisService;
import com.donddok.portfolio.service.PortfolioHoldingService;
import com.donddok.portfolio.service.PortfolioService;
import com.donddok.users.security.JwtTokenProvider;
import com.donddok.users.security.JwtTokenProvider.UnauthorizedTokenException;
import com.donddok.users.service.AuthService;

// 포트폴리오 및 보유 종목 관련 API 요청 처리
@RestController
@RequestMapping("/api/v1/portfolios")
public class PortfolioController {

    // 1. 포트폴리오 및 사용자 인증 서비스 연결
    private final PortfolioService portfolioService;
    private final PortfolioHoldingService holdingService;
    private final PortfolioAnalysisService analysisService;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthService authService;

    // 생성자를 통한 서비스 연결
    public PortfolioController(
            PortfolioService portfolioService,
            PortfolioHoldingService holdingService,
            PortfolioAnalysisService analysisService,
            JwtTokenProvider jwtTokenProvider,
            AuthService authService) {

        this.portfolioService = portfolioService;
        this.holdingService = holdingService;
        this.analysisService = analysisService;
        this.jwtTokenProvider = jwtTokenProvider;
        this.authService = authService;
    }

    // 2. 로그인한 사용자 확인
    // JWT 토큰을 검증하고 실제 사용자의 ID를 반환
    private Long currentUserId(String header) {

        if (header != null && header.startsWith("Bearer ")) {
            try {
                Long userId = jwtTokenProvider.parseUserId(
                        header.substring(7).trim());

                return authService.getUserById(userId).id();

            } catch (UnauthorizedTokenException | IllegalArgumentException e) {
                // 토큰 오류 및 사용자 조회 실패 시 인증 오류로 처리
            }
        }

        throw new PortfolioException(
                HttpStatus.UNAUTHORIZED,
                "PF_UNAUTHORIZED",
                "로그인이 필요합니다."
        );
    }

    // 3. 내 포트폴리오 및 보유 종목 조회
    @GetMapping("/me")
    public PortfolioResponse getPortfolio(
            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false) String header) {

        return portfolioService.getPortfolio(
                currentUserId(header));
    }

    // 4. 신규 포트폴리오 등록
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> createPortfolio(
            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false) String header,
            @RequestBody PortfolioCreateRequest request) {

        var portfolio = portfolioService.createPortfolio(
                currentUserId(header), request);

        return Map.of("portfolioId", portfolio.getPortfolioId());
    }

    // 5. 추가 가능한 종목 검색
    // 현재 포트폴리오에 보유 중인 종목은 검색 결과에서 제외
    @GetMapping("/me/searchable-stocks")
    public List<SearchableStockResponse> searchStocks(
            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false) String header,
            @RequestParam("q") String keyword) {

        return holdingService.searchAvailableStocks(
                currentUserId(header), keyword);
    }

    // 6. 보유 종목 추가
    @PostMapping("/me/holdings")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> addHolding(
            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false) String header,
            @RequestBody HoldingCreateRequest request) {

        var holding = holdingService.addHolding(
                currentUserId(header), request);

        return Map.of("holdingId", holding.getHoldingId());
    }

    // 7. 보유 종목 수량 및 평균 매입 단가 수정
    @PatchMapping("/me/holdings/{holdingId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateHolding(
            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false) String header,
            @PathVariable("holdingId") Long holdingId,
            @RequestBody HoldingUpdateRequest request) {

        holdingService.updateHolding(
                currentUserId(header), holdingId, request);
    }

    // 8. 보유 종목 논리 삭제
    @DeleteMapping("/me/holdings/{holdingId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteHolding(
            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false) String header,
            @PathVariable("holdingId") Long holdingId) {

        holdingService.deleteHolding(
                currentUserId(header), holdingId);
    }

    // 9. 로그인한 사용자의 포트폴리오 자산 분석
    @PostMapping("/me/analysis")
    public PortfolioAnalysisResponse analyzePortfolio(
            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false) String header,
            @RequestBody PortfolioAnalysisRequest request) {

        // 9-1. 로그인 사용자 인증
        Long userId = currentUserId(header);

        // 9-2. 사용자의 포트폴리오 및 보유 종목 조회
        PortfolioResponse portfolio =
                portfolioService.getPortfolio(userId);

        // 9-3. 포트폴리오 등록 여부 확인
        if (!portfolio.hasPortfolio()) {
            throw PortfolioException.portfolioNotFound();
        }

        // 9-4. 현재가 및 환율 정보 확인
        if (request.currentPrices() == null
                || request.exchangeRates() == null) {

            throw PortfolioException.invalidInput(
                    "현재가 및 환율 정보가 필요합니다."
            );
        }

        // 9-5. 자산 분석 실행 및 결과 반환
        try {
            return analysisService.analyzePortfolio(
                    portfolio,
                    request.currentPrices(),
                    request.exchangeRates()
            );

        } catch (IllegalArgumentException e) {
            throw PortfolioException.invalidInput(
                    e.getMessage()
            );
        }
    }
}