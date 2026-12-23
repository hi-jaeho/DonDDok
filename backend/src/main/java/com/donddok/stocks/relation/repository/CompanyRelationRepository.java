package com.donddok.stocks.relation.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.donddok.stocks.relation.dto.CompanyRelationResponse.CenterCompany;
import com.donddok.stocks.relation.dto.CompanyRelationResponse.Relation;

// 기업 관계도 데이터베이스 조회
@Repository
public class CompanyRelationRepository {

    // 1. 데이터베이스 연결
    private final JdbcTemplate jdbcTemplate;

    public CompanyRelationRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // 2. 종목 ID를 이용한 중심 기업 정보 조회
    public Optional<CenterCompany> findCenterCompany(Long stockId) {

        String sql = """
                SELECT
                    c.company_id,
                    c.name,
                    s.ticker
                FROM stocks s
                JOIN companies c
                    ON s.company_id = c.company_id
                WHERE s.stock_id = ?
                  AND s.is_active = 1
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new CenterCompany(
                        rs.getLong("company_id"),
                        rs.getString("name"),
                        rs.getString("ticker")
                ),
                stockId
        ).stream().findFirst();
    }

    // 3. 중심 기업과 연결된 양방향 기업 관계 목록 조회
    public List<Relation> findRelations(Long companyId) {

        String sql = """
                WITH relation_candidates AS (

                    -- 3-1. 정방향 기업 관계 조회
                    SELECT
                        r.relation_id,
                        r.related_company_id,
                        r.relation_type,
                        r.verification_status,
                        r.trade_items,
                        r.ownership_ratio,
                        r.revenue_ratio,
                        r.ai_impact_summary,
                        r.source_provider,
                        r.source_url,
                        r.evidence_text,
                        r.reference_date,
                        0 AS direction_priority
                    FROM company_relations r
                    WHERE r.company_id = ?

                    UNION ALL

                    -- 3-2. 역방향 기업 관계 조회 및 관계 유형 변환
                    SELECT
                        r.relation_id,
                        r.company_id AS related_company_id,

                        CASE r.relation_type
                            WHEN 'SHAREHOLDER' THEN 'INVESTMENT'
                            WHEN 'INVESTMENT' THEN 'SHAREHOLDER'
                            WHEN 'SUPPLIER' THEN 'CUSTOMER'
                            WHEN 'CUSTOMER' THEN 'SUPPLIER'
                        END AS relation_type,

                        r.verification_status,
                        r.trade_items,
                        r.ownership_ratio,
                        NULL AS revenue_ratio,
                        NULL AS ai_impact_summary,
                        r.source_provider,
                        r.source_url,
                        r.evidence_text,
                        r.reference_date,
                        1 AS direction_priority
                    FROM company_relations r
                    WHERE r.related_company_id = ?
                      AND r.relation_type IN (
                          'SHAREHOLDER',
                          'INVESTMENT',
                          'SUPPLIER',
                          'CUSTOMER'
                      )
                ),

                -- 3-3. 동일 기업 및 관계 유형 중복 제거
                ranked_relations AS (
                    SELECT
                        r.*,
                        ROW_NUMBER() OVER (
                            PARTITION BY
                                r.related_company_id,
                                r.relation_type
                            ORDER BY
                                r.reference_date DESC,
                                r.direction_priority ASC,
                                r.relation_id DESC
                        ) AS row_num
                    FROM relation_candidates r
                )

                -- 3-4. 최신 기업 관계 데이터 조회
                SELECT
                    cr.relation_id,
                    cr.related_company_id,
                    c.name AS related_company_name,
                    cr.relation_type,
                    cr.verification_status,
                    cr.trade_items,
                    cr.ownership_ratio,
                    cr.revenue_ratio,
                    cr.ai_impact_summary,
                    cr.source_provider,
                    cr.source_url,
                    cr.evidence_text,
                    cr.reference_date
                FROM ranked_relations cr
                JOIN companies c
                    ON cr.related_company_id = c.company_id
                WHERE cr.row_num = 1
                ORDER BY
                    cr.relation_type,
                    cr.ownership_ratio DESC,
                    cr.revenue_ratio DESC,
                    cr.reference_date DESC,
                    cr.relation_id
                """;

        // 4. 조회 결과를 기업 관계도 응답 DTO로 변환
        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new Relation(

                        // 4-1. 관계 및 기업 식별 정보
                        rs.getLong("relation_id"),
                        rs.getLong("related_company_id"),
                        rs.getString("related_company_name"),

                        // 4-2. 관계 유형 및 검증 상태
                        rs.getString("relation_type"),
                        rs.getString("verification_status"),

                        // 4-3. 거래 및 지분 정보
                        rs.getString("trade_items"),
                        rs.getBigDecimal("ownership_ratio"),
                        rs.getBigDecimal("revenue_ratio"),

                        // 4-4. AI 기업 간 영향 분석
                        rs.getString("ai_impact_summary"),

                        // 4-5. 데이터 출처 및 공시 근거
                        rs.getString("source_provider"),
                        rs.getString("source_url"),
                        rs.getString("evidence_text"),
                        rs.getObject("reference_date", LocalDate.class)
                ),

                // 4-6. 정방향 및 역방향 조회 대상 기업 ID
                companyId,
                companyId
        );
    }
}