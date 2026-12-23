package com.donddok.community.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.donddok.community.domain.PostCategory;
import com.donddok.community.dto.PortfolioSnapshot;
import com.donddok.community.dto.PostCreateRequest;
import com.donddok.community.dto.PostUpdateRequest;
import com.donddok.portfolio.dto.HoldingCreateRequest;
import com.donddok.portfolio.dto.PortfolioCreateRequest;
import com.donddok.portfolio.service.PortfolioService;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CommunityPortfolioShareTest {
    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private CommunityService community;

    @Autowired
    private PortfolioService portfolios;

    @Autowired
    private MockMvc mvc;

    @Test
    void publishedSnapshotSurvivesHoldingChangesAndIsRemovedWhenSharingEnds() throws Exception {
        String email = "community-" + UUID.randomUUID() + "@example.com";
        jdbc.update("INSERT INTO users (email, password_hash, nickname) VALUES (?, ?, ?)",
                email, "!TEST_ACCOUNT_DISABLED!", "커뮤니티 테스트");
        Long userId = jdbc.queryForObject("SELECT user_id FROM users WHERE active_email = ?", Long.class, email);
        Long stockId = jdbc.queryForObject("""
                SELECT stock_id FROM stocks WHERE ticker = '000270' AND country = 'KR' AND is_active = 1
                """, Long.class);
        var portfolio = portfolios.createPortfolio(userId, new PortfolioCreateRequest(
                "내 포트폴리오", null, "KRW",
                List.of(new HoldingCreateRequest(stockId, new BigDecimal("10"), new BigDecimal("70000")))));

        var post = community.createPost(userId, new PostCreateRequest(
                "포트폴리오 공유", "구성을 공유합니다.", PostCategory.PORTFOLIO_SHARE, null, List.of(stockId)));

        var snapshot = post.portfolioSnapshot();
        assertThat(snapshot.scope()).isEqualTo(PortfolioSnapshot.Scope.HOLDINGS);
        assertThat(snapshot.totalReturnRate()).isNull();
        assertThat(snapshot.holdings()).singleElement().satisfies(holding -> {
            assertThat(holding.ticker()).isEqualTo("000270");
            assertThat(holding.weight()).isNull();
            assertThat(holding.returnRate()).isNull();
        });

        jdbc.update("UPDATE portfolio_holdings SET is_deleted = 1 WHERE portfolio_id = ?", portfolio.getPortfolioId());

        mvc.perform(get("/api/community/posts/{postId}", post.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.category").value("PORTFOLIO_SHARE"))
                .andExpect(jsonPath("$.stockTags[0].ticker").value("000270"))
                .andExpect(jsonPath("$.portfolioSnapshot.holdings[0].ticker").value("000270"))
                .andExpect(jsonPath("$.portfolioSnapshot.holdings[0].quantity").doesNotExist())
                .andExpect(jsonPath("$.portfolioSnapshot.holdings[0].avgBuyPrice").doesNotExist());
        assertThat(community.updatePost(userId, post.id(),
                new PostUpdateRequest("제목 수정", "본문 수정", null, null, null)).stockTags()).hasSize(1);
        assertThat(community.updatePost(userId, post.id(),
                new PostUpdateRequest("일반 글", "본문 수정", PostCategory.GENERAL, null, List.of())).portfolioSnapshot()).isNull();
        assertThat(community.getPostDetail(post.id(), null).stockTags()).isEmpty();
        assertThat(community.updatePost(userId, post.id(),
                new PostUpdateRequest("태그 복구", "본문 수정", null, null, List.of(stockId))).stockTags())
                .singleElement().satisfies(tag -> assertThat(tag.stockId()).isEqualTo(stockId));
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM post_portfolio_snapshots WHERE active_post_id = ?
                """, Long.class, post.id())).isZero();
    }
}
