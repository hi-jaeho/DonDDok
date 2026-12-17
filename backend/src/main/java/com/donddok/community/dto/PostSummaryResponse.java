package com.donddok.community.dto;

import com.donddok.community.domain.Post;
import java.time.LocalDateTime;

public record PostSummaryResponse(
        Long id,
        String title,
        Long authorId,
        String authorNickname,
        long viewCount,
        long likeCount,
        int commentCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static PostSummaryResponse from(Post post, long likeCount) {
        return new PostSummaryResponse(
                post.getId(),
                post.getTitle(),
                post.getAuthor().getId(),
                post.getAuthor().getNickname(),
                post.getViewCount(),
                likeCount,
                post.getComments().size(),
                post.getCreatedAt(),
                post.getUpdatedAt()
        );
    }
}