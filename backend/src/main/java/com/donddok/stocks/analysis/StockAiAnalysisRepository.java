package com.donddok.stocks.analysis;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class StockAiAnalysisRepository {
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public StockAiAnalysisRepository(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    public Optional<StockAiAnalysis> findLatest(long stockId) {
        RowMapper<StockAiAnalysis> rowMapper = (row, index) -> {
            Timestamp createdAt = row.getTimestamp("created_at");
            return new StockAiAnalysis(
                row.getLong("stock_id"),
                row.getString("disclosure_quarter"),
                createdAt == null ? null
                    : createdAt.toInstant().atOffset(ZoneOffset.UTC).toString(),
                row.getString("summary"),
                row.getString("summary_status"),
                row.getString("profitability_status"),
                row.getString("profitability_analysis"),
                row.getString("growth_status"),
                row.getString("growth_analysis"),
                row.getString("risk_status"),
                row.getString("risks"),
                row.getString("strengths"),
                readList(row.getString("checkpoints")),
                readList(row.getString("analysis_sources"))
            );
        };
        return jdbc.query("""
            SELECT stock_id, disclosure_quarter, summary_status, analysis_sources,
                   profitability_analysis, profitability_status, growth_analysis,
                   growth_status, risk_status, summary, strengths, risks,
                   checkpoints, created_at
            FROM ai_stock_analyses
            WHERE stock_id = ? AND is_deleted = 0
            ORDER BY created_at DESC, analysis_id DESC
            LIMIT 1
            """, rowMapper, stockId).stream().findFirst();
    }

    public void insert(StockAiAnalysis analysis) {
        jdbc.update("""
            INSERT INTO ai_stock_analyses (
                stock_id, disclosure_quarter, disclosure_source, disclosed_at,
                summary_status, analysis_sources, profitability_analysis,
                profitability_status, growth_analysis, growth_status, risk_status,
                summary, strengths, risks, checkpoints
            ) VALUES (?, ?, 'Yahoo Finance', ?, ?, CAST(? AS JSON), ?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON))
            """,
            analysis.stockId(),
            analysis.periodEnd(),
            LocalDate.parse(analysis.periodEnd()),
            analysis.summaryStatus(),
            writeList(analysis.sources()),
            analysis.profitability(),
            analysis.profitabilityStatus(),
            analysis.growth(),
            analysis.growthStatus(),
            analysis.riskStatus(),
            analysis.summary(),
            analysis.strengths(),
            analysis.risks(),
            writeList(analysis.checkpoints())
        );
    }

    private List<String> readList(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return mapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception exception) {
            return List.of();
        }
    }

    private String writeList(List<String> values) {
        try {
            return mapper.writeValueAsString(values == null ? List.of() : values);
        } catch (Exception exception) {
            return "[]";
        }
    }
}
