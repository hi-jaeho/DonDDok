package com.donddok.users.dto;

public record LoginRequest(
        String email,
        String password
) {
}