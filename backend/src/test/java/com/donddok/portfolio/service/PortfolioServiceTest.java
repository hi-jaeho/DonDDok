package com.donddok.portfolio.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import com.donddok.portfolio.dto.HoldingCreateRequest;
import com.donddok.portfolio.dto.HoldingUpdateRequest;
import com.donddok.portfolio.dto.PortfolioCreateRequest;
import com.donddok.portfolio.dto.PortfolioResponse;
import com.donddok.portfolio.entity.PortfolioHolding;
import com.donddok.portfolio.exception.PortfolioException;

// 포트폴리오 기능 통합 테스트
@SpringBootTest
@Transactional
class PortfolioServiceTest {

    // 1. 테스트할 서비스 연결
    @Autowired
    private PortfolioService portfolioService;

    @Autowired
    private PortfolioHoldingService holdingService;

    // 2. 테스트용 사용자 및 종목 ID 관리
@Autowired
private JdbcTemplate jdbcTemplate;

private Long USER_ID;
private Long KIA_ID;
private Long SK_HYNIX_ID;

// 2-1. 각 테스트 실행 전 독립적인 테스트 데이터 준비
@BeforeEach
void prepareTestData() {

    // 테스트용 임시 사용자 생성
    String email = "portfolio-" + UUID.randomUUID() + "@example.com";

        jdbcTemplate.update(
                """
                INSERT INTO users (email, password_hash, nickname)
                VALUES (?, ?, ?)
                """,
                email,
                "!TEST_ACCOUNT_DISABLED!",
                "포트폴리오테스트"
        );

        // 생성된 테스트 사용자 ID 조회
        USER_ID = jdbcTemplate.queryForObject(
                "SELECT user_id FROM users WHERE active_email = ?",
                Long.class,
                email
        );

        // 기아 종목 ID 조회
        KIA_ID = jdbcTemplate.queryForObject(
                """
                SELECT stock_id FROM stocks
                WHERE ticker = '000270'
                AND country = 'KR'
                AND is_active = 1
                """,
                Long.class
        );

        // SK하이닉스 종목 ID 조회
        SK_HYNIX_ID = jdbcTemplate.queryForObject(
                """
                SELECT stock_id FROM stocks
                WHERE ticker = '000660'
                AND country = 'KR'
                AND is_active = 1
                """,
                Long.class
        );
    }

    // 3. 테스트용 포트폴리오 생성 요청 데이터
    private PortfolioCreateRequest createTestRequest() {

        return new PortfolioCreateRequest(
                "테스트 포트폴리오",
                "장기 투자",
                "KRW",
                List.of(new HoldingCreateRequest(
                        KIA_ID,
                        new BigDecimal("10"),
                        new BigDecimal("70000")
                ))
        );
    }

    // 4. 테스트용 포트폴리오 생성
    private void createTestPortfolio() {
        portfolioService.createPortfolio(USER_ID, createTestRequest());
    }

    // 5. 테스트용 추가 종목 정보 생성
    private HoldingCreateRequest createTestHolding() {

        return new HoldingCreateRequest(
                SK_HYNIX_ID,
                new BigDecimal("5"),
                new BigDecimal("150000")
        );
    }

    // 6. 포트폴리오 생성 및 조회 테스트
    @Test
    void createAndGetPortfolio() {

        createTestPortfolio();

        PortfolioResponse result =
                portfolioService.getPortfolio(USER_ID);

        // 포트폴리오 기본 정보 확인
        assertThat(result.hasPortfolio()).isTrue();
        assertThat(result.hasHoldings()).isTrue();
        assertThat(result.portfolioName()).isEqualTo("테스트 포트폴리오");
        assertThat(result.description()).isEqualTo("장기 투자");
        assertThat(result.baseCurrency()).isEqualTo("KRW");

        // 보유 종목 정보 확인
        assertThat(result.holdings()).hasSize(1);
        assertThat(result.holdings().getFirst().stockId())
                .isEqualTo(KIA_ID);
        assertThat(result.holdings().getFirst().quantity())
                .isEqualByComparingTo("10");
        assertThat(result.holdings().getFirst().avgBuyPrice())
                .isEqualByComparingTo("70000");
    }

    // 7. 포트폴리오 중복 생성 방지 테스트
    @Test
    void duplicatePortfolio() {

        createTestPortfolio();

        PortfolioException exception = assertThrows(
                PortfolioException.class,
                () -> portfolioService.createPortfolio(
                        USER_ID, createTestRequest())
        );

        assertThat(exception.getStatus()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(exception.getCode()).isEqualTo("PF_DUPLICATE_PORTFOLIO");
    }

    // 8. 보유 종목 추가 테스트
    @Test
    void addHolding() {

        createTestPortfolio();

        holdingService.addHolding(USER_ID, createTestHolding());

        PortfolioResponse result =
                portfolioService.getPortfolio(USER_ID);

        assertThat(result.holdings()).hasSize(2);
    }

    // 9. 동일 종목 중복 등록 방지 테스트
    @Test
    void duplicateHolding() {

        createTestPortfolio();

        holdingService.addHolding(USER_ID, createTestHolding());

        PortfolioException exception = assertThrows(
                PortfolioException.class,
                () -> holdingService.addHolding(
                        USER_ID, createTestHolding())
        );

        assertThat(exception.getStatus()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(exception.getCode()).isEqualTo("PF_DUPLICATE_HOLDING");
    }

    // 10. 보유 종목 수정 테스트
    @Test
    void updateHolding() {

        createTestPortfolio();

        PortfolioHolding holding =
                holdingService.addHolding(USER_ID, createTestHolding());

        HoldingUpdateRequest request = new HoldingUpdateRequest(
                new BigDecimal("20"),
                new BigDecimal("160000")
        );

        holdingService.updateHolding(
                USER_ID, holding.getHoldingId(), request);

        var updated = portfolioService.getPortfolio(USER_ID)
                .holdings().stream()
                .filter(h -> h.stockId().equals(SK_HYNIX_ID))
                .findFirst()
                .orElseThrow();

        assertThat(updated.quantity()).isEqualByComparingTo("20");
        assertThat(updated.avgBuyPrice()).isEqualByComparingTo("160000");
    }

    // 11. 보유 종목 삭제 테스트
    @Test
    void deleteHolding() {

        createTestPortfolio();

        PortfolioHolding holding =
                holdingService.addHolding(USER_ID, createTestHolding());

        holdingService.deleteHolding(USER_ID, holding.getHoldingId());

        PortfolioResponse result =
                portfolioService.getPortfolio(USER_ID);

        assertThat(result.holdings()).hasSize(1);
        assertThat(holding.isDeleted()).isTrue();
    }

    // 12. 삭제 종목 재등록 및 복구 테스트
    @Test
    void restoreHolding() {

        createTestPortfolio();

        PortfolioHolding holding =
                holdingService.addHolding(USER_ID, createTestHolding());

        holdingService.deleteHolding(USER_ID, holding.getHoldingId());

        PortfolioHolding restored =
                holdingService.addHolding(USER_ID, createTestHolding());

        assertThat(restored.getHoldingId())
                .isEqualTo(holding.getHoldingId());
        assertThat(restored.isDeleted()).isFalse();

        assertThat(portfolioService.getPortfolio(USER_ID).holdings())
                .hasSize(2);
    }

    // 13. 기존 보유 종목 검색 제외 테스트
    @Test
    void searchAvailableStocks() {

        createTestPortfolio();

        // 등록 전 검색 가능 여부 확인
        assertThat(holdingService.searchAvailableStocks(USER_ID, "000660"))
                .anyMatch(stock -> stock.stockId().equals(SK_HYNIX_ID));

        PortfolioHolding holding =
                holdingService.addHolding(USER_ID, createTestHolding());

        // 등록 이후 검색 결과 제외 확인
        assertThat(holdingService.searchAvailableStocks(USER_ID, "000660"))
                .noneMatch(stock -> stock.stockId().equals(SK_HYNIX_ID));

        holdingService.deleteHolding(USER_ID, holding.getHoldingId());

        // 삭제 이후 재검색 가능 여부 확인
        assertThat(holdingService.searchAvailableStocks(USER_ID, "000660"))
                .anyMatch(stock -> stock.stockId().equals(SK_HYNIX_ID));
    }

    // 14. 잘못된 보유 수량 등록 방지 테스트
    @Test
    void invalidQuantity() {

        createTestPortfolio();

        HoldingCreateRequest request = new HoldingCreateRequest(
                SK_HYNIX_ID,
                BigDecimal.ZERO,
                new BigDecimal("150000")
        );

        PortfolioException exception = assertThrows(
                PortfolioException.class,
                () -> holdingService.addHolding(USER_ID, request)
        );

        assertThat(exception.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(exception.getCode()).isEqualTo("PF_INVALID_INPUT");
    }

    // 15. 잘못된 평균 매수가 등록 방지 테스트
    @Test
    void invalidBuyPrice() {

        createTestPortfolio();

        HoldingCreateRequest request = new HoldingCreateRequest(
                SK_HYNIX_ID,
                new BigDecimal("5"),
                BigDecimal.ZERO
        );

        PortfolioException exception = assertThrows(
                PortfolioException.class,
                () -> holdingService.addHolding(USER_ID, request)
        );

        assertThat(exception.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(exception.getCode()).isEqualTo("PF_INVALID_INPUT");
    }

    // 16. 보유 종목 없이 최초 포트폴리오 생성 방지 테스트
    @Test
    void emptyHoldings() {

        PortfolioCreateRequest request = new PortfolioCreateRequest(
                "테스트 포트폴리오",
                "장기 투자",
                "KRW",
                List.of()
        );

        PortfolioException exception = assertThrows(
                PortfolioException.class,
                () -> portfolioService.createPortfolio(USER_ID, request)
        );

        assertThat(exception.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(exception.getCode()).isEqualTo("PF_INVALID_INPUT");
    }

    // 17. 마지막 보유 종목 삭제 후 기본 정보 유지 테스트
    @Test
    void deleteLastHolding() {

        createTestPortfolio();

        Long holdingId = portfolioService.getPortfolio(USER_ID)
                .holdings().getFirst().holdingId();

        holdingService.deleteHolding(USER_ID, holdingId);

        PortfolioResponse result =
                portfolioService.getPortfolio(USER_ID);

        assertThat(result.hasPortfolio()).isTrue();
        assertThat(result.hasHoldings()).isFalse();
        assertThat(result.holdings()).isEmpty();
    }

    // 18. 존재하지 않는 종목 등록 방지 테스트
    @Test
    void invalidStock() {

        createTestPortfolio();

        HoldingCreateRequest request = new HoldingCreateRequest(
                -1L,
                new BigDecimal("10"),
                new BigDecimal("70000")
        );

        PortfolioException exception = assertThrows(
                PortfolioException.class,
                () -> holdingService.addHolding(USER_ID, request)
        );

        assertThat(exception.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(exception.getCode()).isEqualTo("PF_INVALID_STOCK");
    }

    // 19. 존재하지 않는 보유 종목 삭제 방지 테스트
    @Test
    void holdingNotFound() {

        createTestPortfolio();

        PortfolioException exception = assertThrows(
                PortfolioException.class,
                () -> holdingService.deleteHolding(USER_ID, -1L)
        );

        assertThat(exception.getStatus()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(exception.getCode()).isEqualTo("PF_HOLDING_NOT_FOUND");
    }

    // 20. 포트폴리오 미등록 상태에서 종목 추가 방지 테스트
    @Test
    void portfolioNotFound() {

        PortfolioException exception = assertThrows(
                PortfolioException.class,
                () -> holdingService.addHolding(USER_ID, createTestHolding())
        );

        assertThat(exception.getStatus()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(exception.getCode()).isEqualTo("PF_PORTFOLIO_NOT_FOUND");
    }
}