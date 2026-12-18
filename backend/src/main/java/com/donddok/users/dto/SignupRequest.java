package com.donddok.users.dto;

public record SignupRequest(
        String email,
        String password,
        String nickname
) {
}