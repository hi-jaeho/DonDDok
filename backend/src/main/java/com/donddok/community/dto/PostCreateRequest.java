package com.donddok.community.dto;

public record PostCreateRequest(
        String title,
        String content
) {
}