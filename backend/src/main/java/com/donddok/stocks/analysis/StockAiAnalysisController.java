package com.donddok.stocks.analysis;

import java.time.OffsetDateTime;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/stocks")
public class StockAiAnalysisController {
    private final StockAiAnalysisService service;

    public StockAiAnalysisController(StockAiAnalysisService service) {
        this.service = service;
    }

    @GetMapping("/{stockId}/ai-analysis")
    public ResponseEntity<?> aiAnalysis(@PathVariable("stockId") long stockId) {
        try {
            StockAiAnalysis analysis = service.analyze(stockId);
            return ResponseEntity.ok(Map.of(
                "success", true,
                "data", analysis,
                "timestamp", OffsetDateTime.now()
            ));
        } catch (StockAiAnalysisService.StockNotFoundException exception) {
            return error(HttpStatus.NOT_FOUND, "STOCK_NOT_FOUND", "종목을 찾을 수 없습니다.");
        } catch (StockAiAnalysisService.AnalysisUnavailableException exception) {
            return error(HttpStatus.BAD_GATEWAY, "AI_ANALYSIS_UNAVAILABLE", exception.getMessage());
        }
    }

    private static ResponseEntity<?> error(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(Map.of(
            "success", false,
            "error", Map.of("code", code, "message", message),
            "timestamp", OffsetDateTime.now()
        ));
    }
}
