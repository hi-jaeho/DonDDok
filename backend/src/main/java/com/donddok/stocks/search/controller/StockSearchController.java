package com.donddok.stocks.search.controller;

import com.donddok.stocks.search.repository.StockSearchRepository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/stocks")
public class StockSearchController {
    private final StockSearchRepository stocks;

    public StockSearchController(StockSearchRepository stocks) {
        this.stocks = stocks;
    }

    @GetMapping("/autocomplete")
    public ResponseEntity<?> autocomplete(@RequestParam(name = "q", defaultValue = "") String query) {
        return search(query, 10, false);
    }

    @GetMapping
    public ResponseEntity<?> search(@RequestParam(name = "q", defaultValue = "") String query) {
        return search(query, Integer.MAX_VALUE, true);
    }

    @GetMapping("/{stockId}")
    public ResponseEntity<?> detail(@PathVariable("stockId") long stockId) {
        return stocks.findActive(stockId)
            .<ResponseEntity<?>>map(stock -> ResponseEntity.ok(success(stock)))
            .orElseGet(() -> error(HttpStatus.NOT_FOUND, "STOCK_NOT_FOUND", "종목을 찾을 수 없습니다."));
    }

    private ResponseEntity<?> search(String query, int limit, boolean includeAllOnBlank) {
        String keyword = query.strip();
        if (keyword.length() > 100) {
            return error(HttpStatus.BAD_REQUEST, "COMMON_VALIDATION_ERROR", "검색어는 100자까지 입력할 수 있습니다.");
        }

        if (keyword.isEmpty()) {
            return ResponseEntity.ok(success(includeAllOnBlank ? stocks.findAllActive() : List.of()));
        }

        return ResponseEntity.ok(success(stocks.search(keyword, limit)));
    }

    @ExceptionHandler(DataAccessResourceFailureException.class)
    public ResponseEntity<?> unavailable() {
        return error(HttpStatus.SERVICE_UNAVAILABLE, "STOCK_SEARCH_UNAVAILABLE", "종목 데이터를 불러올 수 없습니다.");
    }

    private static Map<String, Object> success(Object data) {
        return Map.of("success", true, "data", data, "timestamp", OffsetDateTime.now());
    }

    private static ResponseEntity<?> error(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(Map.of(
            "success", false,
            "error", Map.of("code", code, "message", message),
            "timestamp", OffsetDateTime.now()
        ));
    }
}
