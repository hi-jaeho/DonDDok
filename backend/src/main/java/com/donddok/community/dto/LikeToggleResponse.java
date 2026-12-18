package com.donddok.community.dto;

public record LikeToggleResponse(
        boolean liked,
        long likeCount
) {
}