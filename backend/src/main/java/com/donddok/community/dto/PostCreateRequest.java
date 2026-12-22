package com.donddok.community.dto;

public record PostCreateRequest(
        String category,
        String title,
        String content
) {
}