package com.donddok.community.dto;

public record PostUpdateRequest(
        String category,
        String title,
        String content
) {
}