package com.donddok.chat;

import java.text.Normalizer;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

final class ChatQuestionScope {
    static final String REFUSAL = "주식과 경제 관련 질문에만 답변할 수 있어요. 종목, 투자 지표, 경제 뉴스에 대해 물어봐 주세요.";

    private static final Pattern SUBJECT = Pattern.compile(
        "주식|주가|종목|시세|현재가|증시|상장|코스피|코스닥|나스닥|다우지수|시가총액|"
            + "경제|금융|금리|환율|물가|인플레|디플레|기준금리|경기침체|통화정책|재정정책|고용지표|"
            + "투자|증권|펀드|채권|배당|매수|매도|포트폴리오|재무|실적|매출|영업이익|순이익|"
            + "주가수익비율|주가순자산비율|공매도|공시|목표주가|수익률|(?:시장|경기)\\s*(?:전망|흐름|상황|동향)|"
            + "시장에서\\s*주목|(?<![a-z0-9])(?:per|pbr|roe|roa|eps|ebitda|etfs?|ipos?|"
            + "gdp|cpi|ppi|fomc|p/e|p/b|stocks?|bonds?|dividends?|earnings|inflation|"
            + "economy|economics|investments?|investing|interest\\s+rates?|exchange\\s+rates?|stock\\s+market)(?![a-z0-9])",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern FOLLOW_UP = Pattern.compile(
        "(?:쉽게|더\\s*쉽게|조금\\s*더|더\\s*자세히|다시|간단히|한\\s*줄로)\\s*"
            + "(?:설명해(?:\\s*줘|\\s*주세요)?|알려\\s*줘|말해\\s*줘|요약해\\s*줘)[.!?\\s]*"
    );

    private ChatQuestionScope() {
    }

    static boolean allows(String question, List<Map<String, Object>> history) {
        String normalized = Normalizer.normalize(question, Normalizer.Form.NFKC);
        if (SUBJECT.matcher(normalized).find()) return true;
        if (!FOLLOW_UP.matcher(normalized).matches()) return false;

        // Skip the question just saved and inspect its immediately preceding answer.
        if (history.size() < 3) return false;
        Map<String, Object> previousAnswer = history.get(history.size() - 2);
        return "ASSISTANT".equals(previousAnswer.get("role"))
            && previousAnswer.get("content") instanceof String answer
            && !REFUSAL.equals(answer)
            && SUBJECT.matcher(Normalizer.normalize(answer, Normalizer.Form.NFKC)).find();
    }
}
