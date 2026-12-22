package com.donddok.stocks.relation.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.donddok.stocks.relation.dto.CompanyRelationResponse;
import com.donddok.stocks.relation.dto.CompanyRelationResponse.Relation;
import com.donddok.stocks.relation.repository.CompanyRelationRepository;

// 기업 관계도 조회 및 주요 관계 기업 선정
@Service
@Transactional(readOnly = true)
public class CompanyRelationService {

    // 1. 기업 관계 유형
    private static final List<String> TYPES = List.of(
            "SHAREHOLDER",
            "INVESTMENT",
            "SUPPLIER",
            "CUSTOMER"
    );

    // 2. 기업 관계 데이터 조회 Repository 연결
    private final CompanyRelationRepository repository;

    public CompanyRelationService(
            CompanyRelationRepository repository) {

        this.repository = repository;
    }

    // 3. 중심 기업과 기업 관계 목록 조회
    public CompanyRelationResponse getCompanyRelations(Long stockId) {

        // 3-1. 종목 ID 유효성 확인
        if (stockId == null || stockId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "올바른 종목 ID를 입력해주세요."
            );
        }

        // 3-2. 중심 기업 정보 조회
        var center = repository.findCenterCompany(stockId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "기업 정보를 찾을 수 없습니다."
                ));

        // 3-3. 양방향 기업 관계 조회
        var rows = repository.findRelations(
                center.companyId()
        );

        // 3-4. 주요 관계 기업 선정 및 결과 반환
        return new CompanyRelationResponse(
                center,
                select(rows, center.companyId())
        );
    }

    // 4. 주요 관계 기업 선정
    private List<Relation> select(
            List<Relation> rows,
            Long centerId) {

        // 4-1. 자기 자신 및 지원하지 않는 관계 유형 제외
        var candidates = rows.stream()
                .filter(r ->
                        !centerId.equals(r.relatedCompanyId()))
                .filter(r ->
                        TYPES.contains(r.relationType()))
                .toList();

        // 4-2. 기업별 검증된 관계 유형 집계
        var roles = candidates.stream()
                .filter(r ->
                        "VERIFIED".equals(r.verificationStatus()))
                .collect(Collectors.groupingBy(
                        Relation::relatedCompanyId,
                        Collectors.mapping(
                                Relation::relationType,
                                Collectors.toSet()
                        )
                ));

        // 4-3. 검증 여부, 기업 중요도, 최신성 기준 정렬
        Comparator<Relation> order = Comparator

                // 공시를 통해 검증된 관계 우선
                .comparingInt((Relation r) ->
                        "VERIFIED".equals(
                                r.verificationStatus()
                        ) ? 0 : 1
                )

                // 기업 관계 중요도 점수가 높은 순서
                .thenComparingDouble(r ->
                        -score(
                                r,
                                roles.getOrDefault(
                                        r.relatedCompanyId(),
                                        Set.of()
                                ).size()
                        )
                )

                // 동점인 경우 최신 공시 우선
                .thenComparing(
                        Relation::referenceDate,
                        Comparator.nullsLast(
                                Comparator.reverseOrder()
                        )
                )

                // 동일 점수 및 기준일인 경우 정렬 순서 고정
                .thenComparing(Relation::relatedCompanyId)
                .thenComparing(Relation::relationId);

        // 4-4. 선정 기업 및 관계 유형별 개수 관리
        List<Relation> selected = new ArrayList<>();

        Set<Long> used = new HashSet<>();

        Map<String, Integer> counts = new HashMap<>();

        // 4-5. 관계 유형별 최대 2개, 전체 최대 8개 선정
        for (Relation r : candidates.stream().sorted(order).toList()) {

            String type = r.relationType();

            // 관계 유형별 최대 표시 개수 확인
            if (counts.getOrDefault(type, 0) >= 2) {
                continue;
            }

            // 동일 기업 중복 표시 방지
            if (!used.add(r.relatedCompanyId())) {
                continue;
            }

            selected.add(r);

            counts.merge(type, 1, Integer::sum);
        }

        // 4-6. 그래프 관계 유형 표시 순서 유지
        selected.sort(
                Comparator.comparingInt(
                        r -> TYPES.indexOf(r.relationType())
                )
        );

        return selected;
    }

    // 5. 기업 관계 중요도 점수 계산
    // 화면 표시 기업 선정에만 사용하는 내부 점수
    private double score(Relation r, int roleCount) {

        // 5-1. 관계 유형별 영향 비율 확인
        var ratio = switch (r.relationType()) {

            case "SHAREHOLDER", "INVESTMENT" ->
                    r.ownershipRatio();

            case "CUSTOMER" ->
                    r.revenueRatio();

            default -> null;
        };

        // 5-2. 지분율 또는 매출 비중 반영
        double points = ratio == null
                ? 0
                : Math.min(
                        100,
                        Math.max(0, ratio.doubleValue())
                );

        // 5-3. 복수의 기업 관계가 확인된 경우 가산점
        if (roleCount > 1) {
            points += 10;
        }

        // 5-4. 공급사 및 고객사 거래 관계 확인
        boolean trade =
                "CUSTOMER".equals(r.relationType())
                || "SUPPLIER".equals(r.relationType());

        // 5-5. 구체적인 거래 품목이 확인된 경우 가산점
        if (trade && present(r.tradeItems())) {
            points += 8;
        }

        // 5-6. 공시 근거 및 출처 확인 시 가산점
        if (present(r.evidenceText())
                && present(r.sourceUrl())) {

            points += 3;
        }

        // 5-7. 경영 참여 목적의 출자 관계 가산점
        if ("INVESTMENT".equals(r.relationType())
                && r.evidenceText() != null) {

            String evidence = r.evidenceText()
                    .replaceAll("\\s+", "");

            if (evidence.contains("경영참여")
                    || evidence.contains("경영권참가")) {

                points += 8;
            }
        }

        return points;
    }

    // 6. 실제 데이터 등록 여부 확인
    private boolean present(String value) {

        return value != null
                && !Set.of(
                        "",
                        "-",
                        "미공개",
                        "해당 없음"
                ).contains(value.strip());
    }
}