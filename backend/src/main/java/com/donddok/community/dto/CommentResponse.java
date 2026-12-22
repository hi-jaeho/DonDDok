package com.donddok.community.dto;

import com.donddok.community.domain.Comment;
import java.time.LocalDateTime;

public record CommentResponse(
        Long id,
        Long postId,
        Long authorId,
        String authorNickname,
        String content,
        long likeCount,
        boolean likedByMe,
        boolean mine,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static CommentResponse from(Comment comment, Long currentUserId) {
        Long authorId = comment.getAuthor().getId();
        boolean isMine = currentUserId != null && authorId != null && authorId.equals(currentUserId);
        long likeCount = comment.getLikes().size();
        boolean likedByMe = currentUserId != null && comment.getLikes().stream()
                .anyMatch(like -> like.getUser().getId() != null && like.getUser().getId().equals(currentUserId));

        return new CommentResponse(
                comment.getId(),
                comment.getPost().getId(),
                authorId,
                comment.getAuthor().getNickname(),
                comment.getContent(),
                likeCount,
                likedByMe,
                isMine,
                comment.getCreatedAt(),
                comment.getUpdatedAt()
        );
    }
}