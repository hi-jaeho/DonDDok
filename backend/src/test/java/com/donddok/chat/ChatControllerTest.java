package com.donddok.chat;

import com.donddok.users.security.JwtTokenProvider;
import java.util.List;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.same;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;

class ChatControllerTest {
    @ParameterizedTest
    @CsvSource({"true, true", "true, false", "false, true"})
    void readsProfileOnlyWhenSignedInAndRequested(boolean signedIn, boolean includeContext) throws Exception {
        var chats = mock(ChatRepository.class);
        var gemini = mock(GeminiClient.class);
        var market = mock(ChatMarketData.class);
        var profiles = mock(ChatUserContext.class);
        var tokens = mock(JwtTokenProvider.class);
        var controller = new ChatController(chats, gemini, market, profiles, new GuestChatStore(), tokens, true);
        var profile = new ChatUserContext.Snapshot("테스트", false, null, null, null, List.of());
        String question = "내 닉네임 알려줘";
        when(tokens.parseUserId("test-token")).thenReturn(7L);
        when(profiles.load(7L)).thenReturn(profile);
        when(market.lookup(question)).thenReturn(new ChatMarketData.Context("", false));

        MockHttpServletRequestBuilder chatRequest = post("/ai/v1/chat/stream")
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"message":"%s","includePortfolioContext":%s}
                """.formatted(question, includeContext));
        if (signedIn) chatRequest.header(HttpHeaders.AUTHORIZATION, "Bearer test-token");
        MockMvcBuilders.standaloneSetup(controller).build().perform(chatRequest)
            .andExpect(request().asyncStarted()).andReturn().getAsyncResult(5_000);

        if (signedIn && includeContext) {
            verify(profiles).load(7L);
            verify(gemini).stream(any(), eq(""), same(profile), any());
        } else {
            verifyNoInteractions(profiles);
            verify(gemini).stream(any(), eq(""), eq(null), any());
        }
    }
}
