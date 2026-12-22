package com.donddok.community.dto;

import com.donddok.community.domain.Post;
import java.time.LocalDateTime;

public record PostSummaryResponse(
        Long id,
        String category,
        String title,
        Long authorId,
        String authorNickname,
        int viewCount,
        int likeCount,
        boolean recommended,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static PostSummaryResponse from(Post post, long likeCount) {
        return new PostSummaryResponse(
                post.getId(),
                post.getCategory(),
                post.getTitle(),
                post.getAuthor().getId(),
                post.getAuthor().getNickname(),
                post.getViewCount(),
                (int) likeCount,
                post.isRecommended(),
                post.getCreatedAt(),
                post.getUpdatedAt()
        );
    }
}