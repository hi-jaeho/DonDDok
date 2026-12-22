package com.donddok.config;

import java.util.List;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
public class LocalSchemaAndSeedConfig {

    private record SeedStock(
        String ticker, String name, String nameKo,
        String country, String market, String sector, String currency
    ) {}

    @Bean
    ApplicationRunner initLocalSchemaAndStocks(JdbcTemplate jdbc) {
        return args -> {
            try {
                jdbc.execute("""
                    CREATE TABLE IF NOT EXISTS comment_likes (
                        comment_id BIGINT NOT NULL,
                        user_id BIGINT NOT NULL,
                        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        PRIMARY KEY (comment_id, user_id)
                    )
                    """);
            } catch (Exception ignored) {
            }

            try {
                jdbc.execute("""
                    CREATE TABLE IF NOT EXISTS user_settings (
                        user_id BIGINT PRIMARY KEY,
                        all_alerts TINYINT(1) NOT NULL DEFAULT 1,
                        report_alerts TINYINT(1) NOT NULL DEFAULT 1,
                        disclosure_alerts TINYINT(1) NOT NULL DEFAULT 1,
                        auto_play_next_audio TINYINT(1) NOT NULL DEFAULT 1,
                        playback_speed DOUBLE NOT NULL DEFAULT 1.2,
                        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    )
                    """);
            } catch (Exception ignored) {
            }

            List<SeedStock> seeds = List.of(
                new SeedStock("005930", "Samsung Electronics", "삼성전자", "KR", "KOSPI", "Semiconductors", "KRW"),
                new SeedStock("000660", "SK hynix", "SK하이닉스", "KR", "KOSPI", "Semiconductors", "KRW"),
                new SeedStock("035420", "NAVER", "NAVER", "KR", "KOSPI", "Internet", "KRW"),
                new SeedStock("005380", "Hyundai Motor", "현대차", "KR", "KOSPI", "Automobiles", "KRW"),
                new SeedStock("AAPL", "Apple Inc.", "애플", "US", "NASDAQ", "Technology", "USD"),
                new SeedStock("MSFT", "Microsoft Corp.", "마이크로소프트", "US", "NASDAQ", "Technology", "USD"),
                new SeedStock("NVDA", "NVIDIA Corp.", "엔비디아", "US", "NASDAQ", "Semiconductors", "USD"),
                new SeedStock("TSLA", "Tesla Inc.", "테슬라", "US", "NASDAQ", "Automobiles", "USD"),
                new SeedStock("7203", "Toyota Motor Corp.", "도요타자동차", "JP", "TSE", "Automobiles", "JPY"),
                new SeedStock("6758", "Sony Group Corp.", "소니그룹", "JP", "TSE", "Electronics", "JPY"),
                new SeedStock("8306", "Mitsubishi UFJ Financial Group", "미쓰비시UFJ파이낸셜", "JP", "TSE", "Banking", "JPY"),
                new SeedStock("9984", "SoftBank Group Corp.", "소프트뱅크그룹", "JP", "TSE", "Telecom/Investment", "JPY")
            );

            String insertStock = """
                INSERT IGNORE INTO stocks
                  (ticker, name, name_ko, country, market, sector, currency, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1)
                """;
            for (SeedStock s : seeds) {
                try {
                    jdbc.update(insertStock, s.ticker(), s.name(), s.nameKo(), s.country(), s.market(), s.sector(), s.currency());
                } catch (Exception ignored) {
                }
            }
        };
    }
}