package com.donddok.portfolio.controller;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.donddok.portfolio.dto.HoldingCreateRequest;
import com.donddok.portfolio.dto.PortfolioResponse;
import com.donddok.portfolio.entity.Portfolio;
import com.donddok.portfolio.entity.PortfolioHolding;
import com.donddok.portfolio.exception.PortfolioException;
import com.donddok.portfolio.exception.PortfolioExceptionHandler;
import com.donddok.portfolio.service.PortfolioAnalysisService;
import com.donddok.portfolio.service.PortfolioHoldingService;
import com.donddok.portfolio.service.PortfolioService;
import com.donddok.users.dto.UserResponse;
import com.donddok.users.security.JwtTokenProvider;
import com.donddok.users.service.AuthService;

class PortfolioControllerTest {

    // 1. 실제 DB 연결 없이 테스트할 모의 서비스 생성
    private final PortfolioService portfolios =
            mock(PortfolioService.class);

    private final PortfolioHoldingService holdings =
            mock(PortfolioHoldingService.class);

    private final AuthService auth =
            mock(AuthService.class);

    // 2. 테스트 전용 로그인 토큰 생성
    private final JwtTokenProvider tokens =
            new JwtTokenProvider("test-only-key-".repeat(4), 60000);

    private final String bearer =
            "Bearer " + tokens.createToken(7L, "test@example.com");

    // 3. 테스트에 사용할 API 경로 및 요청 데이터
    private final String base = "/api/v1/portfolios";
    private final String items = base + "/me/holdings";

    private final String body = """
            {"stockId":101,"quantity":20,"avgBuyPrice":2000}
            """;

    private MockMvc mvc;

    // 4. 각 테스트 실행 전 로그인 사용자 및 Controller 설정
    @BeforeEach
    void setup() {

        when(auth.getUserById(7L)).thenReturn(
                new UserResponse(
                        7L, "test@example.com", "test", null
                )
        );

        mvc = MockMvcBuilders.standaloneSetup(
                new PortfolioController(
                portfolios,
                holdings,
                mock(PortfolioAnalysisService.class),
                tokens,
                auth
            ))
                .setControllerAdvice(new PortfolioExceptionHandler())
                .build();
    }

    // 5. 로그인 인증 실패 및 탈퇴 사용자 접근 차단 테스트
    @Test
    void rejectsMissingOrInvalidTokenAndDeletedUser() throws Exception {

        // 로그인 토큰이 없는 경우
        mvc.perform(get(base + "/me"))
                .andExpect(status().isUnauthorized());

        // 유효하지 않은 토큰인 경우
        mvc.perform(delete(items + "/5")
                        .header("Authorization", "Bearer invalid"))
                .andExpect(status().isUnauthorized());

        // 존재하지 않거나 탈퇴한 사용자인 경우
        when(auth.getUserById(7L))
                .thenThrow(new IllegalArgumentException());

        mvc.perform(get(base + "/me")
                        .header("Authorization", bearer))
                .andExpect(status().isUnauthorized());

        // 인증 실패 시 포트폴리오 서비스가 실행되지 않았는지 확인
        verifyNoInteractions(portfolios, holdings);
    }

    // 6. 본인 포트폴리오 조회 및 등록 테스트
    @Test
    void readsAndCreatesOwnPortfolio() throws Exception {

        // 포트폴리오가 없는 사용자 설정
        when(portfolios.getPortfolio(7L)).thenReturn(
                new PortfolioResponse(
                        false, false, null, null,
                        null, null, List.of()
                )
        );

        // 다른 사용자 ID를 전달해도 로그인한 사용자 기준으로 조회
        mvc.perform(get(base + "/me?userId=99")
                        .header("Authorization", bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasPortfolio").value(false));

        // 포트폴리오 등록 성공 상황 설정
        Portfolio portfolio = mock(Portfolio.class);

        when(portfolio.getPortfolioId()).thenReturn(3L);

        when(portfolios.createPortfolio(eq(7L), any()))
                .thenReturn(portfolio);

        // 포트폴리오 등록 요청 및 결과 확인
        mvc.perform(post(base)
                        .header("Authorization", bearer)
                        .contentType("application/json")
                        .content("{\"portfolioName\":\"test\","
                                + "\"baseCurrency\":\"KRW\","
                                + "\"holdings\":[" + body + "]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.portfolioId").value(3));
    }

    // 7. 보유 종목 검색, 추가, 수정 및 삭제 테스트
    @Test
    void searchesAddsUpdatesAndDeletesOwnHolding() throws Exception {

        // 7-1. 종목 검색
        mvc.perform(get(base + "/me/searchable-stocks")
                        .param("q", "기아")
                        .header("Authorization", bearer))
                .andExpect(status().isOk());

        verify(holdings).searchAvailableStocks(7L, "기아");

        // 7-2. 보유 종목 추가
        PortfolioHolding holding = mock(PortfolioHolding.class);

        when(holding.getHoldingId()).thenReturn(5L);

        when(holdings.addHolding(eq(7L), any()))
                .thenReturn(holding);

        mvc.perform(post(items)
                        .header("Authorization", bearer)
                        .contentType("application/json")
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.holdingId").value(5));

        // 7-3. 보유 수량 및 평균 매입 단가 수정
        mvc.perform(patch(items + "/5")
                        .header("Authorization", bearer)
                        .contentType("application/json")
                        .content("{\"quantity\":30,\"avgBuyPrice\":2200}"))
                .andExpect(status().isNoContent());

        verify(holdings).updateHolding(
                eq(7L),
                eq(5L),
                argThat(r -> r.quantity().intValueExact() == 30)
        );

        // 7-4. 보유 종목 삭제
        mvc.perform(delete(items + "/5")
                        .header("Authorization", bearer))
                .andExpect(status().isNoContent());

        verify(holdings).deleteHolding(7L, 5L);
    }

    // 8. 동일 종목 중복 등록 시 예외 처리 테스트
    @Test
    void duplicateHoldingReturnsConflict() throws Exception {

        when(holdings.addHolding(
                eq(7L), any(HoldingCreateRequest.class)))
                .thenThrow(PortfolioException.duplicateHolding());

        mvc.perform(post(items)
                        .header("Authorization", bearer)
                        .contentType("application/json")
                        .content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code")
                        .value("PF_DUPLICATE_HOLDING"));
    }
}