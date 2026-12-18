package com.donddok.community.dto;

public record PostUpdateRequest(
        String title,
        String content
) {
}