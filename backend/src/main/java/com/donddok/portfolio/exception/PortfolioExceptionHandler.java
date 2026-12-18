package com.donddok.portfolio.exception;

import java.util.Map;
import java.util.Objects;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

// 포트폴리오 API에서 발생하는 전용 예외 처리
@RestControllerAdvice(basePackages = "com.donddok.portfolio.controller")
public class PortfolioExceptionHandler {

    // 1. 포트폴리오 예외 발생 시 오류 응답 생성
    @ExceptionHandler(PortfolioException.class)
    public ResponseEntity<Map<String, String>> handlePortfolioException(
            PortfolioException e) {

        return ResponseEntity
                .status(Objects.requireNonNull(e.getStatus()))
                .body(Map.of(
                        "code", e.getCode(),
                        "message", e.getMessage()
                ));
    }
}