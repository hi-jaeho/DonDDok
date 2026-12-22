package com.donddok.community.service;

import com.donddok.community.domain.Comment;
import com.donddok.community.domain.CommentLike;
import com.donddok.community.domain.Post;
import com.donddok.community.domain.PostLike;
import com.donddok.community.dto.*;
import com.donddok.community.repository.CommentLikeRepository;
import com.donddok.community.repository.CommentRepository;
import com.donddok.community.repository.PostLikeRepository;
import com.donddok.community.repository.PostRepository;
import com.donddok.users.domain.User;
import com.donddok.users.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CommunityService {

    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final PostLikeRepository postLikeRepository;
    private final CommentLikeRepository commentLikeRepository;
    private final UserRepository userRepository;

    public CommunityService(
            PostRepository postRepository,
            CommentRepository commentRepository,
            PostLikeRepository postLikeRepository,
            CommentLikeRepository commentLikeRepository,
            UserRepository userRepository
    ) {
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.postLikeRepository = postLikeRepository;
        this.commentLikeRepository = commentLikeRepository;
        this.userRepository = userRepository;
    }

    public List<PostSummaryResponse> getPosts() {
        return postRepository.findAllActiveWithAuthor().stream()
                .map(post -> PostSummaryResponse.from(
                        post,
                        postLikeRepository.countByIdPostId(post.getId())
                ))
                .toList();
    }

    @Transactional
    public PostDetailResponse getPostDetail(Long postId, Long currentUserId) {
        Post post = findPost(postId);
        post.increaseViewCount();

        long likeCount = postLikeRepository.countByIdPostId(postId);
        boolean likedByMe = currentUserId != null
                && postLikeRepository.findByIdPostIdAndIdUserId(postId, currentUserId).isPresent();

        List<CommentResponse> comments = toCommentResponses(postId, currentUserId);

        return PostDetailResponse.from(post, likeCount, likedByMe, currentUserId, comments);
    }

    @Transactional
    public PostDetailResponse createPost(Long userId, PostCreateRequest request) {
        User author = findUser(userId);
        String category = (request.category() == null || request.category().isBlank())
                ? "GENERAL"
                : request.category().trim();
        String title = request.title() == null ? "" : request.title().trim();
        String content = request.content() == null ? "" : request.content().trim();

        if (title.isBlank()) {
            throw new IllegalArgumentException("제목을 입력해 주세요.");
        }
        if (title.length() > 200) {
            throw new IllegalArgumentException("제목은 200자 이내로 입력해 주세요.");
        }
        if (content.isBlank()) {
            throw new IllegalArgumentException("내용을 입력해 주세요.");
        }

        Post saved = postRepository.save(new Post(author, category, title, content));
        return PostDetailResponse.from(saved, 0L, false, userId, List.of());
    }

    @Transactional
    public PostDetailResponse updatePost(Long userId, Long postId, PostUpdateRequest request) {
        Post post = findPost(postId);
        validateAuthor(post.getAuthor().getId(), userId, "본인이 작성한 게시글만 수정할 수 있습니다.");

        String title = request.title() == null ? "" : request.title().trim();
        String content = request.content() == null ? "" : request.content().trim();

        if (title.isBlank()) {
            throw new IllegalArgumentException("제목을 입력해 주세요.");
        }
        if (title.length() > 200) {
            throw new IllegalArgumentException("제목은 200자 이내로 입력해 주세요.");
        }
        if (content.isBlank()) {
            throw new IllegalArgumentException("내용을 입력해 주세요.");
        }

        post.update(post.getCategory(), title, content);

        long likeCount = postLikeRepository.countByIdPostId(postId);
        boolean likedByMe = postLikeRepository.findByIdPostIdAndIdUserId(postId, userId).isPresent();
        List<CommentResponse> comments = toCommentResponses(postId, userId);

        return PostDetailResponse.from(post, likeCount, likedByMe, userId, comments);
    }

    @Transactional
    public void deletePost(Long userId, Long postId) {
        Post post = findPost(postId);
        validateAuthor(post.getAuthor().getId(), userId, "본인이 작성한 게시글만 삭제할 수 있습니다.");
        post.softDelete();
    }

    @Transactional
    public LikeToggleResponse toggleLike(Long userId, Long postId) {
        Post post = findPost(postId);
        User user = findUser(userId);

        boolean liked;
        var existing = postLikeRepository.findByIdPostIdAndIdUserId(postId, userId);
        if (existing.isPresent()) {
            postLikeRepository.delete(existing.get());
            post.decreaseLikeCount();
            liked = false;
        } else {
            postLikeRepository.save(new PostLike(post, user));
            post.increaseLikeCount();
            liked = true;
        }

        long likeCount = postLikeRepository.countByIdPostId(postId);
        return new LikeToggleResponse(liked, likeCount);
    }

    @Transactional
    public CommentResponse createComment(Long userId, Long postId, CommentCreateRequest request) {
        Post post = findPost(postId);
        User author = findUser(userId);
        String content = request.content() == null ? "" : request.content().trim();

        if (content.isBlank()) {
            throw new IllegalArgumentException("댓글 내용을 입력해 주세요.");
        }
        if (content.length() > 500) {
            throw new IllegalArgumentException("댓글은 500자 이내로 입력해 주세요.");
        }

        Comment saved = commentRepository.save(new Comment(post, author, content));
        return CommentResponse.from(saved, userId);
    }

    @Transactional
    public LikeToggleResponse toggleCommentLike(Long userId, Long postId, Long commentId) {
        findPost(postId);
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new IllegalArgumentException("댓글을 찾을 수 없습니다."));

        if (!comment.getPost().getId().equals(postId)) {
            throw new IllegalArgumentException("해당 게시글의 댓글이 아닙니다.");
        }

        User user = findUser(userId);

        boolean liked;
        var existing = commentLikeRepository.findByIdCommentIdAndIdUserId(commentId, userId);
        if (existing.isPresent()) {
            commentLikeRepository.delete(existing.get());
            liked = false;
        } else {
            commentLikeRepository.save(new CommentLike(comment, user));
            liked = true;
        }

        long likeCount = commentLikeRepository.countByIdCommentId(commentId);
        return new LikeToggleResponse(liked, likeCount);
    }

    @Transactional
    public void deleteComment(Long userId, Long postId, Long commentId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new IllegalArgumentException("댓글을 찾을 수 없습니다."));

        if (!comment.getPost().getId().equals(postId)) {
            throw new IllegalArgumentException("해당 게시글의 댓글이 아닙니다.");
        }

        validateAuthor(comment.getAuthor().getId(), userId, "본인이 작성한 댓글만 삭제할 수 있습니다.");
        commentRepository.delete(comment);
    }

    private List<CommentResponse> toCommentResponses(Long postId, Long currentUserId) {
        return commentRepository.findByPostIdOrderByCreatedAtAsc(postId)
                .stream()
                .map(comment -> CommentResponse.from(comment, currentUserId))
                .toList();
    }

    private Post findPost(Long postId) {
        return postRepository.findActiveById(postId)
                .orElseThrow(() -> new IllegalArgumentException("게시글을 찾을 수 없습니다."));
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("회원 정보를 찾을 수 없습니다."));
    }

    private void validateAuthor(Long authorId, Long currentUserId, String message) {
        if (authorId == null || !authorId.equals(currentUserId)) {
            throw new ForbiddenOperationException(message);
        }
    }

    public static class ForbiddenOperationException extends RuntimeException {
        public ForbiddenOperationException(String message) {
            super(message);
        }
    }
}