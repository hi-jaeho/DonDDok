package com.donddok.community.controller;

import com.donddok.community.dto.*;
import com.donddok.community.service.CommunityService;
import com.donddok.community.service.CommunityService.ForbiddenOperationException;
import com.donddok.users.security.JwtTokenProvider;
import com.donddok.users.security.JwtTokenProvider.UnauthorizedTokenException;
import java.util.Collections;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/community/posts")
public class CommunityController {

    private final CommunityService communityService;
    private final JwtTokenProvider jwtTokenProvider;

    public CommunityController(CommunityService communityService, JwtTokenProvider jwtTokenProvider) {
        this.communityService = communityService;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @GetMapping
    public ResponseEntity<List<PostSummaryResponse>> getPosts() {
        return ResponseEntity.ok(communityService.getPosts());
    }

    @GetMapping("/{postId}")
    public ResponseEntity<PostDetailResponse> getPostDetail(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @PathVariable Long postId
    ) {
        Long currentUserId = extractOptionalUserId(authHeader);
        return ResponseEntity.ok(communityService.getPostDetail(postId, currentUserId));
    }

    @PostMapping
    public ResponseEntity<PostDetailResponse> createPost(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @RequestBody PostCreateRequest request
    ) {
        Long userId = extractRequiredUserId(authHeader);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(communityService.createPost(userId, request));
    }

    @PatchMapping("/{postId}")
    public ResponseEntity<PostDetailResponse> updatePost(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @PathVariable Long postId,
            @RequestBody PostUpdateRequest request
    ) {
        Long userId = extractRequiredUserId(authHeader);
        return ResponseEntity.ok(communityService.updatePost(userId, postId, request));
    }

    @DeleteMapping("/{postId}")
    public ResponseEntity<Object> deletePost(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @PathVariable Long postId
    ) {
        Long userId = extractRequiredUserId(authHeader);
        communityService.deletePost(userId, postId);
        return ResponseEntity.ok(Collections.singletonMap("message", "게시글이 삭제되었습니다."));
    }

    @PostMapping("/{postId}/like")
    public ResponseEntity<LikeToggleResponse> toggleLike(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @PathVariable Long postId
    ) {
        Long userId = extractRequiredUserId(authHeader);
        return ResponseEntity.ok(communityService.toggleLike(userId, postId));
    }

    @PostMapping("/{postId}/comments")
    public ResponseEntity<CommentResponse> createComment(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @PathVariable Long postId,
            @RequestBody CommentCreateRequest request
    ) {
        Long userId = extractRequiredUserId(authHeader);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(communityService.createComment(userId, postId, request));
    }

    @PostMapping("/{postId}/comments/{commentId}/like")
    public ResponseEntity<LikeToggleResponse> toggleCommentLike(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @PathVariable Long postId,
            @PathVariable Long commentId
    ) {
        Long userId = extractRequiredUserId(authHeader);
        return ResponseEntity.ok(communityService.toggleCommentLike(userId, postId, commentId));
    }

    @DeleteMapping("/{postId}/comments/{commentId}")
    public ResponseEntity<Object> deleteComment(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @PathVariable Long postId,
            @PathVariable Long commentId
    ) {
        Long userId = extractRequiredUserId(authHeader);
        communityService.deleteComment(userId, postId, commentId);
        return ResponseEntity.ok(Collections.singletonMap("message", "댓글이 삭제되었습니다."));
    }

    private Long extractRequiredUserId(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new UnauthorizedTokenException("인증 토큰이 없습니다.");
        }
        String token = authHeader.substring(7).trim();
        if (token.isEmpty()) {
            throw new UnauthorizedTokenException("인증 토큰이 비어 있습니다.");
        }
        return jwtTokenProvider.parseUserId(token);
    }

    private Long extractOptionalUserId(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        String token = authHeader.substring(7).trim();
        if (token.isEmpty()) {
            return null;
        }
        try {
            return jwtTokenProvider.parseUserId(token);
        } catch (UnauthorizedTokenException ex) {
            return null;
        }
    }

    @ExceptionHandler(UnauthorizedTokenException.class)
    public ResponseEntity<Object> handleUnauthorized(UnauthorizedTokenException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Collections.singletonMap("message", ex.getMessage()));
    }

    @ExceptionHandler(ForbiddenOperationException.class)
    public ResponseEntity<Object> handleForbidden(ForbiddenOperationException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Collections.singletonMap("message", ex.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Object> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Collections.singletonMap("message", ex.getMessage()));
    }
}