package com.donddok.stocks.relation.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.donddok.stocks.relation.dto.CompanyRelationResponse;
import com.donddok.stocks.relation.dto.CompanyRelationResponse.CenterCompany;
import com.donddok.stocks.relation.dto.CompanyRelationResponse.Relation;
import com.donddok.stocks.relation.repository.CompanyRelationRepository;

// 기업 관계도 조회 및 주요 관계 기업 선정
@Service
@Transactional(readOnly = true)
public class CompanyRelationService {

    // 1. 기업 관계도 Repository 연결
    private final CompanyRelationRepository relationRepository;

    public CompanyRelationService(
            CompanyRelationRepository relationRepository) {

        this.relationRepository = relationRepository;
    }

    // 2. 관계 유형별 최대 표시 개수
    private static final int MAX_PER_TYPE = 2;

    // 3. 관계도에 표시할 기업 관계 유형
    private static final List<String> RELATION_TYPES = List.of(
            "SHAREHOLDER",
            "INVESTMENT",
            "SUPPLIER",
            "CUSTOMER"
    );

    // 4. 기업 관계도 전체 조회
    public CompanyRelationResponse getCompanyRelations(Long stockId) {

        // 4-1. 종목 ID 유효성 확인
        if (stockId == null || stockId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "올바른 종목 ID를 입력해주세요."
            );
        }

        // 4-2. 중심 기업 정보 조회
        CenterCompany centerCompany = relationRepository
                .findCenterCompany(stockId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "기업 정보를 찾을 수 없습니다."
                ));

        // 4-3. 전체 관계 기업 조회
        List<Relation> relations = relationRepository
                .findRelations(centerCompany.companyId());

        // 4-4. 주요 관계 기업 선정
        List<Relation> selectedRelations = selectRelations(
                relations,
                centerCompany.companyId()
        );

        // 4-5. 중심 기업 및 관계 기업 목록 반환
        return new CompanyRelationResponse(
                centerCompany,
                selectedRelations
        );
    }

    // 5. 관계 유형별 주요 기업 선정
    private List<Relation> selectRelations(
            List<Relation> relations,
            Long centerCompanyId) {

        List<Relation> selected = new ArrayList<>();

        // 동일 기업 중복 표시 방지
        Set<Long> selectedCompanyIds = new HashSet<>();

        // 중심 기업 자기 자신 제외
        selectedCompanyIds.add(centerCompanyId);

        // 5-1. 관계 유형별 기업 분류
        for (String type : RELATION_TYPES) {

            List<Relation> candidates = relations.stream()

                    // 현재 관계 유형에 해당하는 기업만 조회
                    .filter(relation ->
                            type.equals(relation.relationType()))

                    // 실제 관계 및 영향력 우선 정렬
                    .sorted(getRelationComparator())

                    .toList();

            int count = 0;

            // 5-2. 유형별 최대 2개 기업 선정
            for (Relation relation : candidates) {

                if (count >= MAX_PER_TYPE) {
                    break;
                }

                // 이미 선정된 기업 제외
                if (!selectedCompanyIds.add(
                        relation.relatedCompanyId())) {
                    continue;
                }

                selected.add(relation);
                count++;
            }
        }

        return selected;
    }

    // 6. 주요 관계 기업 선정 기준
    // TODO: AI 중요도 평가 연동 후 선정 기준 확장
    private Comparator<Relation> getRelationComparator() {

        return Comparator

                // 6-1. 실제 확인된 관계 우선
                .comparingInt((Relation relation) ->
                        "VERIFIED".equals(
                                relation.verificationStatus()
                        ) ? 0 : 1
                )

                // 6-2. 지분율 또는 매출 비중이 높은 기업 우선
                .thenComparing(
                        this::getInfluenceRatio,
                        Comparator.nullsLast(
                                Comparator.reverseOrder()
                        )
                )

                // 6-3. 최신 공시 정보 우선
                .thenComparing(
                        Relation::referenceDate,
                        Comparator.nullsLast(
                                Comparator.reverseOrder()
                        )
                )

                // 6-4. 동일 조건일 경우 기업 ID 순으로 정렬
                .thenComparing(Relation::relatedCompanyId);
    }

    // 7. 관계 유형별 영향력 수치 확인
    private BigDecimal getInfluenceRatio(Relation relation) {

        return switch (relation.relationType()) {

            // 주요 주주 및 출자 기업은 지분율 기준
            case "SHAREHOLDER", "INVESTMENT" ->
                    relation.ownershipRatio();

            // 공급사 및 고객사는 공개된 매출 비중 기준
            case "SUPPLIER", "CUSTOMER" ->
                    relation.revenueRatio();

            default -> null;
        };
    }
}