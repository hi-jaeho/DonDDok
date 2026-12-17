package com.donddok.users.controller;

import com.donddok.users.dto.PasswordChangeRequest;
import com.donddok.users.dto.UserResponse;
import com.donddok.users.dto.UserSettingResponse;
import com.donddok.users.dto.UserSettingUpdateRequest;
import com.donddok.users.security.JwtTokenProvider;
import com.donddok.users.security.JwtTokenProvider.UnauthorizedTokenException;
import com.donddok.users.service.UserService;
import java.util.Collections;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final JwtTokenProvider jwtTokenProvider;

    public UserController(UserService userService, JwtTokenProvider jwtTokenProvider) {
        this.userService = userService;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getMyInfo(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader
    ) {
        Long userId = extractUserId(authHeader);
        return ResponseEntity.ok(userService.getBasicInfo(userId));
    }

    @PatchMapping("/me/password")
    public ResponseEntity<Object> changePassword(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @RequestBody PasswordChangeRequest request
    ) {
        Long userId = extractUserId(authHeader);
        userService.changePassword(userId, request);
        return ResponseEntity.ok(Collections.singletonMap("message", "비밀번호가 변경되었습니다."));
    }

    @GetMapping("/me/settings")
    public ResponseEntity<UserSettingResponse> getMySettings(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader
    ) {
        Long userId = extractUserId(authHeader);
        return ResponseEntity.ok(userService.getUserSettings(userId));
    }

    @PatchMapping("/me/settings")
    public ResponseEntity<UserSettingResponse> updateMySettings(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @RequestBody UserSettingUpdateRequest request
    ) {
        Long userId = extractUserId(authHeader);
        return ResponseEntity.ok(userService.updateUserSettings(userId, request));
    }

    private Long extractUserId(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new UnauthorizedTokenException("인증 토큰이 없습니다.");
        }
        String token = authHeader.substring(7).trim();
        if (token.isEmpty()) {
            throw new UnauthorizedTokenException("인증 토큰이 비어 있습니다.");
        }
        return jwtTokenProvider.parseUserId(token);
    }

    @ExceptionHandler(UnauthorizedTokenException.class)
    public ResponseEntity<Object> handleUnauthorized(UnauthorizedTokenException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Collections.singletonMap("message", ex.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Object> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Collections.singletonMap("message", ex.getMessage()));
    }
}