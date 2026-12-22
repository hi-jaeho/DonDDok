package com.donddok.community.service;

import com.donddok.community.domain.Comment;
import com.donddok.community.domain.CommentLike;
import com.donddok.community.domain.Post;
import com.donddok.community.domain.PostCategory;
import com.donddok.community.dto.*;
import com.donddok.community.repository.CommentLikeRepository;
import com.donddok.community.repository.CommentRepository;
import com.donddok.community.repository.PostLikeRepository;
import com.donddok.community.repository.PostRepository;
import com.donddok.community.repository.PostStockTagRepository;
import com.donddok.users.domain.User;
import com.donddok.users.repository.UserRepository;
import java.util.HashSet;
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
    private final PortfolioSnapshotService snapshots;
    private final PostStockTagRepository stockTags;

    public CommunityService(
            PostRepository postRepository,
            CommentRepository commentRepository,
            PostLikeRepository postLikeRepository,
            CommentLikeRepository commentLikeRepository,
            UserRepository userRepository,
            PortfolioSnapshotService snapshots,
            PostStockTagRepository stockTags
    ) {
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.postLikeRepository = postLikeRepository;
        this.commentLikeRepository = commentLikeRepository;
        this.userRepository = userRepository;
        this.snapshots = snapshots;
        this.stockTags = stockTags;
    }

    public List<PostSummaryResponse> getPosts() {
        return postRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(post -> PostSummaryResponse.from(
                        post,
                        postLikeRepository.countByPostId(post.getId()),
                        commentRepository.countByPostId(post.getId())
                ))
                .toList();
    }

    @Transactional
    public PostDetailResponse getPostDetail(Long postId, Long currentUserId) {
        Post post = lockPost(postId);
        post.increaseViewCount();

        long likeCount = postLikeRepository.countByPostId(postId);
        boolean likedByMe = currentUserId != null
                && postLikeRepository.exists(postId, currentUserId);

        List<CommentResponse> comments = toCommentResponses(postId, currentUserId);

        return PostDetailResponse.from(post, likeCount, likedByMe, currentUserId, comments, getSnapshot(post), stockTags.findByPostId(postId));
    }

    @Transactional
    public PostDetailResponse createPost(Long userId, PostCreateRequest request) {
        User author = findUser(userId);
        String title = request.title() == null ? "" : request.title().trim();
        String content = request.content() == null ? "" : request.content().trim();

        if (title.isBlank()) {
            throw new IllegalArgumentException("제목을 입력해 주세요.");
        }
        if (title.length() > 120) {
            throw new IllegalArgumentException("제목은 120자 이내로 입력해 주세요.");
        }
        if (content.isBlank()) {
            throw new IllegalArgumentException("내용을 입력해 주세요.");
        }

        PostCategory category = request.category() == null ? PostCategory.GENERAL : request.category();
        Post saved = postRepository.save(new Post(author, title, content, category));
        var tags = updateStockTags(saved.getId(), request.stockTagIds(), List.of());
        PortfolioSnapshot snapshot = updateSnapshot(saved, userId, request.portfolioScope(), null);
        return PostDetailResponse.from(saved, 0L, false, userId, List.of(), snapshot, tags);
    }

    @Transactional
    public PostDetailResponse updatePost(Long userId, Long postId, PostUpdateRequest request) {
        Post post = lockPost(postId);
        validateAuthor(post.getAuthor().getId(), userId, "본인이 작성한 게시글만 수정할 수 있습니다.");

        String title = request.title() == null ? "" : request.title().trim();
        String content = request.content() == null ? "" : request.content().trim();

        if (title.isBlank()) {
            throw new IllegalArgumentException("제목을 입력해 주세요.");
        }
        if (title.length() > 120) {
            throw new IllegalArgumentException("제목은 120자 이내로 입력해 주세요.");
        }
        if (content.isBlank()) {
            throw new IllegalArgumentException("내용을 입력해 주세요.");
        }

        var tags = updateStockTags(postId, request.stockTagIds(), stockTags.findByPostId(postId));
        PortfolioSnapshot existing = getSnapshot(post);
        post.update(title, content, request.category());
        PortfolioSnapshot snapshot = updateSnapshot(post, userId, request.portfolioScope(), existing);

        long likeCount = postLikeRepository.countByPostId(postId);
        boolean likedByMe = postLikeRepository.exists(postId, userId);
        List<CommentResponse> comments = toCommentResponses(postId, userId);

        return PostDetailResponse.from(post, likeCount, likedByMe, userId, comments, snapshot, tags);
    }

    @Transactional
    public void deletePost(Long userId, Long postId) {
        Post post = lockPost(postId);
        validateAuthor(post.getAuthor().getId(), userId, "본인이 작성한 게시글만 삭제할 수 있습니다.");
        if (PostCategory.PORTFOLIO_SHARE.name().equals(post.getCategory())) {
            snapshots.remove(postId);
        }
        updateStockTags(postId, List.of(), stockTags.findByPostId(postId));
        post.markDeleted();
    }

    @Transactional
    public LikeToggleResponse toggleLike(Long userId, Long postId) {
        lockPost(postId);
        findUser(userId);
        boolean liked = postLikeRepository.toggle(postId, userId);
        long likeCount = postLikeRepository.countByPostId(postId);
        return new LikeToggleResponse(liked, likeCount);
    }

    @Transactional
    public CommentResponse createComment(Long userId, Long postId, CommentCreateRequest request) {
        Post post = lockPost(postId);
        User author = findUser(userId);
        String content = request.content() == null ? "" : request.content().trim();

        if (content.isBlank()) {
            throw new IllegalArgumentException("댓글 내용을 입력해 주세요.");
        }
        if (content.length() > 500) {
            throw new IllegalArgumentException("댓글은 500자 이내로 입력해 주세요.");
        }

        Comment saved = commentRepository.save(new Comment(post, author, content));
        return CommentResponse.from(saved, userId, 0L, false);
    }

    @Transactional
    public LikeToggleResponse toggleCommentLike(Long userId, Long postId, Long commentId) {
        lockPost(postId);
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new IllegalArgumentException("댓글을 찾을 수 없습니다."));

        if (!comment.getPost().getId().equals(postId)) {
            throw new IllegalArgumentException("해당 게시글의 댓글이 아닙니다.");
        }

        User user = findUser(userId);

        boolean liked;
        var existing = commentLikeRepository.findByCommentIdAndUserId(commentId, userId);
        if (existing.isPresent()) {
            commentLikeRepository.delete(existing.get());
            liked = false;
        } else {
            commentLikeRepository.save(new CommentLike(comment, user));
            liked = true;
        }

        long likeCount = commentLikeRepository.countByCommentId(commentId);
        return new LikeToggleResponse(liked, likeCount);
    }

    @Transactional
    public void deleteComment(Long userId, Long postId, Long commentId) {
        lockPost(postId);
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new IllegalArgumentException("댓글을 찾을 수 없습니다."));

        if (!comment.getPost().getId().equals(postId)) {
            throw new IllegalArgumentException("해당 게시글의 댓글이 아닙니다.");
        }

        validateAuthor(comment.getAuthor().getId(), userId, "본인이 작성한 댓글만 삭제할 수 있습니다.");
        comment.markDeleted();
    }

    private List<StockTagResponse> updateStockTags(Long postId, List<Long> ids, List<StockTagResponse> existing) {
        if (ids == null) return existing;

        var selectedIds = new HashSet<>(ids);
        if (ids.size() > 3 || selectedIds.size() != ids.size() || selectedIds.contains(null)) {
            throw new IllegalArgumentException("관련 종목은 중복 없이 최대 3개까지 선택해 주세요.");
        }

        var existingIds = existing.stream().map(StockTagResponse::stockId).toList();
        if (selectedIds.size() == existingIds.size() && selectedIds.containsAll(existingIds)) return existing;

        for (Long stockId : ids) {
            if (!existingIds.contains(stockId) && !stockTags.add(postId, stockId)) {
                throw new IllegalArgumentException("선택한 관련 종목을 찾을 수 없습니다.");
            }
        }
        for (Long stockId : existingIds) {
            if (!selectedIds.contains(stockId)) stockTags.remove(postId, stockId);
        }
        return stockTags.findByPostId(postId);
    }

    private PortfolioSnapshot getSnapshot(Post post) {
        return PostCategory.PORTFOLIO_SHARE.name().equals(post.getCategory()) ? snapshots.read(post.getId()) : null;
    }

    private PortfolioSnapshot updateSnapshot(Post post, Long userId, PortfolioSnapshot.Scope scope,
                                             PortfolioSnapshot existing) {
        if (!PostCategory.PORTFOLIO_SHARE.name().equals(post.getCategory())) {
            if (existing != null) snapshots.remove(post.getId());
            return null;
        }
        if (existing != null && (scope == null || scope == existing.scope())) return existing;
        return snapshots.capture(post.getId(), userId, scope == null ? PortfolioSnapshot.Scope.HOLDINGS : scope);
    }

    private List<CommentResponse> toCommentResponses(Long postId, Long currentUserId) {
        return commentRepository.findByPostIdOrderByCreatedAtAsc(postId)
                .stream()
                .map(comment -> CommentResponse.from(
                        comment, currentUserId, commentLikeRepository.countByCommentId(comment.getId()),
                        currentUserId != null && commentLikeRepository
                                .findByCommentIdAndUserId(comment.getId(), currentUserId).isPresent()))
                .toList();
    }

    private Post lockPost(Long postId) {
        return postRepository.findPostById(postId)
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
