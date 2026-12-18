"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  createCommentRequest,
  deleteCommentRequest,
  deletePostRequest,
  getPostDetailRequest,
  togglePostLikeRequest,
  updatePostRequest,
} from "../api";
import type { PostDetail } from "../types";

interface PostDetailPageProps {
  postId: number;
  onBack: () => void;
}

function formatDate(dateValue?: string): string {
  if (!dateValue) {
    return "-";
  }
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }
  return parsed.toLocaleString("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PostDetailPage({ postId, onBack }: PostDetailPageProps) {
  const [post, setPost] = useState<PostDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [isTogglingLike, setIsTogglingLike] = useState(false);
  const [isDeletingPost, setIsDeletingPost] = useState(false);

  const [commentInput, setCommentInput] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const detail = await getPostDetailRequest(postId);
      setPost(detail);
      setEditTitle(detail.title);
      setEditContent(detail.content);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "게시글을 불러오지 못했습니다."
      );
    } finally {
      setIsLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleToggleLike() {
    if (!post || isTogglingLike) {
      return;
    }
    setErrorMessage(null);
    setIsTogglingLike(true);
    try {
      const res = await togglePostLikeRequest(post.id);
      setPost((prev) =>
        prev
          ? {
              ...prev,
              likedByMe: res.liked,
              likeCount: res.likeCount,
            }
          : prev
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "좋아요 처리에 실패했습니다."
      );
    } finally {
      setIsTogglingLike(false);
    }
  }

  async function handleUpdateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!post) {
      return;
    }
    setErrorMessage(null);
    if (!editTitle.trim() || !editContent.trim()) {
      setErrorMessage("제목과 내용을 모두 입력해 주세요.");
      return;
    }

    setIsSavingEdit(true);
    try {
      const updated = await updatePostRequest(post.id, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });
      setPost(updated);
      setIsEditing(false);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "게시글 수정에 실패했습니다."
      );
    } finally {
      setIsSavingEdit(false);
    }
  }

  async function handleDeletePost() {
    if (!post || isDeletingPost) {
      return;
    }
    setErrorMessage(null);
    setIsDeletingPost(true);
    try {
      await deletePostRequest(post.id);
      onBack();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "게시글 삭제에 실패했습니다."
      );
      setIsDeletingPost(false);
    }
  }

  async function handleCommentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!post) {
      return;
    }
    setCommentError(null);
    if (!commentInput.trim()) {
      setCommentError("댓글 내용을 입력해 주세요.");
      return;
    }

    setIsSubmittingComment(true);
    try {
      const created = await createCommentRequest(post.id, {
        content: commentInput.trim(),
      });
      setPost((prev) =>
        prev
          ? {
              ...prev,
              comments: [...prev.comments, created],
            }
          : prev
      );
      setCommentInput("");
    } catch (err) {
      setCommentError(
        err instanceof Error ? err.message : "댓글 작성에 실패했습니다."
      );
    } finally {
      setIsSubmittingComment(false);
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!post) {
      return;
    }
    setCommentError(null);
    try {
      await deleteCommentRequest(post.id, commentId);
      setPost((prev) =>
        prev
          ? {
              ...prev,
              comments: prev.comments.filter((c) => c.id !== commentId),
            }
          : prev
      );
    } catch (err) {
      setCommentError(
        err instanceof Error ? err.message : "댓글 삭제에 실패했습니다."
      );
    }
  }

  return (
    <main>
      <div>
        <button type="button" onClick={onBack}>
          목록으로
        </button>
      </div>

      {isLoading && <p>게시글을 불러오는 중...</p>}
      {!isLoading && errorMessage && <p role="alert">{errorMessage}</p>}

      {!isLoading && post && (
        <>
          <article>
            {isEditing ? (
              <form onSubmit={handleUpdateSubmit}>
                <div>
                  <label htmlFor="edit-post-title">제목</label>
                  <input
                    id="edit-post-title"
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="edit-post-content">내용</label>
                  <textarea
                    id="edit-post-content"
                    rows={5}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={isSavingEdit}>
                  {isSavingEdit ? "저장 중..." : "수정 완료"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setEditTitle(post.title);
                    setEditContent(post.content);
                  }}
                >
                  취소
                </button>
              </form>
            ) : (
              <>
                <h1>{post.title}</h1>
                <div>
                  <span>작성자: {post.authorNickname}</span>
                  <span> · 조회 {post.viewCount}</span>
                  <span> · {formatDate(post.createdAt)}</span>
                </div>
                <p>{post.content}</p>
              </>
            )}

            <div>
              <button
                type="button"
                onClick={handleToggleLike}
                disabled={isTogglingLike}
              >
                {post.likedByMe ? "좋아요 취소" : "좋아요"} ({post.likeCount})
              </button>

              {post.mine && !isEditing && (
                <>
                  <button type="button" onClick={() => setIsEditing(true)}>
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={handleDeletePost}
                    disabled={isDeletingPost}
                  >
                    {isDeletingPost ? "삭제 중..." : "삭제"}
                  </button>
                </>
              )}
            </div>
          </article>

          <section aria-label="댓글">
            <h2>댓글 ({post.comments.length})</h2>

            <form onSubmit={handleCommentSubmit}>
              <div>
                <label htmlFor="comment-content">댓글 작성</label>
                <input
                  id="comment-content"
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="댓글을 입력하세요"
                />
                <button type="submit" disabled={isSubmittingComment}>
                  {isSubmittingComment ? "등록 중..." : "등록"}
                </button>
              </div>
              {commentError && <p role="alert">{commentError}</p>}
            </form>

            {post.comments.length === 0 ? (
              <p>아직 댓글이 없습니다.</p>
            ) : (
              <ul>
                {post.comments.map((comment) => (
                  <li key={comment.id}>
                    <strong>{comment.authorNickname}</strong>
                    <span> · {formatDate(comment.createdAt)}</span>
                    <p>{comment.content}</p>
                    {comment.mine && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment.id)}
                      >
                        삭제
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}