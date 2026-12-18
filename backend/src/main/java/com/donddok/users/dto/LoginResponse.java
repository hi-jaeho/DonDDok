package com.donddok.users.dto;

public record LoginResponse(
        String token,
        String tokenType,
        UserResponse user
) {
}