package com.donddok.community.dto;

import com.donddok.community.domain.Comment;
import java.time.LocalDateTime;

public record CommentResponse(
        Long id,
        Long authorId,
        String authorNickname,
        String content,
        boolean mine,
        long likeCount,
        boolean liked,
        LocalDateTime createdAt
) {
    public static CommentResponse from(Comment comment, Long currentUserId, long likeCount, boolean liked) {
        boolean isMine = currentUserId != null
                && comment.getAuthor().getId() != null
                && comment.getAuthor().getId().equals(currentUserId);
        return new CommentResponse(
                comment.getId(),
                comment.getAuthor().getId(),
                comment.getAuthor().getNickname(),
                comment.getContent(),
                isMine,
                likeCount,
                liked,
                comment.getCreatedAt()
        );
    }
}
