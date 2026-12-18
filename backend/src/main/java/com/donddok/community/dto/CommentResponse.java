package com.donddok.community.dto;

import com.donddok.community.domain.Comment;
import java.time.LocalDateTime;

public record CommentResponse(
        Long id,
        Long authorId,
        String authorNickname,
        String content,
        boolean mine,
        LocalDateTime createdAt
) {
    public static CommentResponse from(Comment comment, Long currentUserId) {
        boolean isMine = currentUserId != null
                && comment.getAuthor().getId() != null
                && comment.getAuthor().getId().equals(currentUserId);
        return new CommentResponse(
                comment.getId(),
                comment.getAuthor().getId(),
                comment.getAuthor().getNickname(),
                comment.getContent(),
                isMine,
                comment.getCreatedAt()
        );
    }
}