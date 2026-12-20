package com.donddok.reports.controller;

import com.donddok.users.security.JwtTokenProvider;
import com.donddok.users.security.JwtTokenProvider.UnauthorizedTokenException;
import org.springframework.stereotype.Component;

@Component
public class ReportUserResolver {

    private final JwtTokenProvider jwtTokenProvider;

    public ReportUserResolver(JwtTokenProvider jwtTokenProvider) {
        this.jwtTokenProvider = jwtTokenProvider;
    }

    public Long extractRequiredUserId(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new UnauthorizedTokenException("인증 토큰이 없습니다.");
        }
        String token = authHeader.substring(7).trim();
        if (token.isEmpty()) {
            throw new UnauthorizedTokenException("인증 토큰이 비어 있습니다.");
        }
        return jwtTokenProvider.parseUserId(token);
    }

    public Long extractOptionalUserId(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        String token = authHeader.substring(7).trim();
        if (token.isEmpty()) {
            return null;
        }
        try {
            return jwtTokenProvider.parseUserId(token);
        } catch (UnauthorizedTokenException ex) {
            return null;
        }
    }
}
