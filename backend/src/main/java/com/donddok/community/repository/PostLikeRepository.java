package com.donddok.community.repository;

import com.donddok.community.domain.PostLike;
import com.donddok.community.domain.PostLike.PostLikeId;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PostLikeRepository extends JpaRepository<PostLike, PostLikeId> {
    long countByIdPostId(Long postId);
    Optional<PostLike> findByIdPostIdAndIdUserId(Long postId, Long userId);
}