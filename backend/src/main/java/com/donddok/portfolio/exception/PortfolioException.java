package com.donddok.portfolio.exception;

import org.springframework.http.HttpStatus;

// 포트폴리오 전용 예외 정의
public class PortfolioException extends RuntimeException {

    // 1. HTTP 상태 코드 및 오류 코드
    private final HttpStatus status;
    private final String code;

    // 2. 예외 생성자
    public PortfolioException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    // 3. 잘못된 입력값
    public static PortfolioException invalidInput(String message) {
        return new PortfolioException(
                HttpStatus.BAD_REQUEST,
                "PF_INVALID_INPUT",
                message
        );
    }

    // 4. 포트폴리오 미존재
    public static PortfolioException portfolioNotFound() {
        return new PortfolioException(
                HttpStatus.NOT_FOUND,
                "PF_PORTFOLIO_NOT_FOUND",
                "등록된 포트폴리오가 없습니다."
        );
    }

    // 5. 보유 종목 미존재
    public static PortfolioException holdingNotFound() {
        return new PortfolioException(
                HttpStatus.NOT_FOUND,
                "PF_HOLDING_NOT_FOUND",
                "등록된 보유 종목을 찾을 수 없습니다."
        );
    }

    // 6. 포트폴리오 중복 생성
    public static PortfolioException duplicatePortfolio() {
        return new PortfolioException(
                HttpStatus.CONFLICT,
                "PF_DUPLICATE_PORTFOLIO",
                "이미 등록된 포트폴리오가 있습니다."
        );
    }

    // 7. 보유 종목 중복 등록
    public static PortfolioException duplicateHolding() {
        return new PortfolioException(
                HttpStatus.CONFLICT,
                "PF_DUPLICATE_HOLDING",
                "이미 등록된 종목입니다."
        );
    }

    // 8. 존재하지 않거나 비활성화된 종목
    public static PortfolioException invalidStock() {
        return new PortfolioException(
                HttpStatus.BAD_REQUEST,
                "PF_INVALID_STOCK",
                "존재하지 않거나 비활성화된 종목입니다."
        );
    }

    // 9. Getter 메서드
    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}