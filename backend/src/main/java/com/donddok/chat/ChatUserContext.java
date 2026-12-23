package com.donddok.chat;

import com.donddok.portfolio.dto.HoldingResponse;
import com.donddok.portfolio.dto.PortfolioResponse;
import com.donddok.portfolio.service.PortfolioService;
import com.donddok.users.service.UserService;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
class ChatUserContext {
    private final PortfolioService portfolios;
    private final UserService users;

    ChatUserContext(PortfolioService portfolios, UserService users) {
        this.portfolios = portfolios;
        this.users = users;
    }

    Snapshot load(long userId) {
        String nickname = users.getBasicInfo(userId).nickname();
        PortfolioResponse portfolio = portfolios.getPortfolio(userId);
        return new Snapshot(nickname, portfolio.hasPortfolio(), portfolio.portfolioName(),
            portfolio.description(), portfolio.baseCurrency(),
            portfolio.holdings().stream().map(Holding::from).toList());
    }

    record Snapshot(String nickname, boolean hasPortfolio, String portfolioName,
                    String investmentMemo, String baseCurrency, List<Holding> holdings) {}

    record Holding(String name, String ticker, String market, String currency,
                   BigDecimal quantity, BigDecimal averageBuyPrice) {
        static Holding from(HoldingResponse holding) {
            return new Holding(holding.stockName(), holding.ticker(), holding.market(),
                holding.currency(), holding.quantity(), holding.avgBuyPrice());
        }
    }
}
