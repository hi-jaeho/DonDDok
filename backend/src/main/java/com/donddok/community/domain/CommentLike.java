package com.donddok.community.domain;

import com.donddok.users.domain.User;
import jakarta.persistence.*;
import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.Objects;

@Entity
@Table(name = "comment_likes")
public class CommentLike {

    @EmbeddedId
    private CommentLikeId id;

    @MapsId("commentId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "comment_id", nullable = false)
    private Comment comment;

    @MapsId("userId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected CommentLike() {
    }

    public CommentLike(Comment comment, User user) {
        this.comment = comment;
        this.user = user;
        this.id = new CommentLikeId(comment.getId(), user.getId());
    }

    @PrePersist
    protected void onCreate() {
        if (this.id == null && this.comment != null && this.user != null) {
            this.id = new CommentLikeId(this.comment.getId(), this.user.getId());
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    public CommentLikeId getId() {
        return id;
    }

    public Comment getComment() {
        return comment;
    }

    public User getUser() {
        return user;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    @Embeddable
    public static class CommentLikeId implements Serializable {

        @Column(name = "comment_id")
        private Long commentId;

        @Column(name = "user_id")
        private Long userId;

        protected CommentLikeId() {
        }

        public CommentLikeId(Long commentId, Long userId) {
            this.commentId = commentId;
            this.userId = userId;
        }

        public Long getCommentId() {
            return commentId;
        }

        public Long getUserId() {
            return userId;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof CommentLikeId that)) return false;
            return Objects.equals(commentId, that.commentId) && Objects.equals(userId, that.userId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(commentId, userId);
        }
    }
}