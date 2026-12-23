package com.donddok.stocks.relation.controller;

import java.time.OffsetDateTime;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.donddok.stocks.relation.dto.CompanyRelationResponse;
import com.donddok.stocks.relation.service.CompanyRelationService;

// 기업 관계도 조회 API 요청 처리
@RestController
@RequestMapping("/api/v1/stocks")
public class CompanyRelationController {

    // 1. 기업 관계도 서비스 연결
    private final CompanyRelationService relationService;

    public CompanyRelationController(
            CompanyRelationService relationService) {

        this.relationService = relationService;
    }

    // 2. 선택한 종목의 기업 관계도 조회
    @GetMapping("/{stockId}/relations")
    public ResponseEntity<?> getCompanyRelations(
            @PathVariable("stockId") Long stockId) {

        // 2-1. 중심 기업 및 주요 관계 기업 조회
        CompanyRelationResponse response =
                relationService.getCompanyRelations(stockId);

        // 2-2. 조회 성공 응답 반환
        return ResponseEntity.ok(
                Map.of(
                        "success", true,
                        "data", response,
                        "timestamp", OffsetDateTime.now()
                )
        );
    }

    // 3. 기업 관계도 조회 예외 처리
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> handleRelationException(
            ResponseStatusException e) {

        // 3-1. 오류 코드 구분
        String code = switch (e.getStatusCode().value()) {
            case 400 -> "INVALID_STOCK_ID";
            case 404 -> "COMPANY_NOT_FOUND";
            default -> "COMPANY_RELATION_ERROR";
        };

        // 3-2. 오류 메시지 확인
        String message = e.getReason() != null
                ? e.getReason()
                : "기업 관계도 조회에 실패했습니다.";

        // 3-3. 오류 응답 반환
        return ResponseEntity
                .status(e.getStatusCode())
                .body(
                        Map.of(
                                "success", false,
                                "error", Map.of(
                                        "code", code,
                                        "message", message
                                ),
                                "timestamp", OffsetDateTime.now()
                        )
                );
    }
}