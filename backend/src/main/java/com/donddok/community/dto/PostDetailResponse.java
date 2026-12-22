package com.donddok.community.dto;

import com.donddok.community.domain.Post;
import java.time.LocalDateTime;
import java.util.List;

public record PostDetailResponse(
        Long id,
        String title,
        String content,
        String category,
        PortfolioSnapshot portfolioSnapshot,
        List<StockTagResponse> stockTags,
        Long authorId,
        String authorNickname,
        long viewCount,
        long likeCount,
        boolean likedByMe,
        boolean mine,
        List<CommentResponse> comments,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static PostDetailResponse from(
            Post post,
            long likeCount,
            boolean likedByMe,
            Long currentUserId,
            List<CommentResponse> comments,
            PortfolioSnapshot portfolioSnapshot,
            List<StockTagResponse> stockTags
    ) {
        boolean isMine = currentUserId != null
                && post.getAuthor().getId() != null
                && post.getAuthor().getId().equals(currentUserId);
        return new PostDetailResponse(
                post.getId(),
                post.getTitle(),
                post.getContent(),
                post.getCategory(),
                portfolioSnapshot,
                stockTags,
                post.getAuthor().getId(),
                post.getAuthor().getNickname(),
                post.getViewCount(),
                likeCount,
                likedByMe,
                isMine,
                comments,
                post.getCreatedAt(),
                post.getUpdatedAt()
        );
    }
}
