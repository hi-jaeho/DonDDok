package com.donddok.community.repository;

import com.donddok.community.domain.CommentLike;
import com.donddok.community.domain.CommentLike.CommentLikeId;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentLikeRepository extends JpaRepository<CommentLike, CommentLikeId> {
    long countByIdCommentId(Long commentId);
    Optional<CommentLike> findByIdCommentIdAndIdUserId(Long commentId, Long userId);
}