"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

interface CommentItem {
  id: number;
  content: string;
  authorName?: string;
  authorId?: number;
  likeCount?: number;
  liked?: boolean;
  isMine?: boolean;
  createdAt?: string;
}

interface PostDetail {
  id: number;
  title: string;
  content: string;
  authorName?: string;
  authorId?: number;
  viewCount?: number;
  likeCount?: number;
  liked?: boolean;
  isMine?: boolean;
  createdAt?: string;
  comments?: CommentItem[];
}

interface CurrentUser {
  id: number;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

async function requestCommunity(path: string, init?: RequestInit) {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("donddok_access_token") : null;
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });
}

function decodeUserIdFromToken(): number | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem("donddok_access_token");
  if (!token) return null;
  try {
    const payloadBase64 = token.split(".")[1];
    if (!payloadBase64) return null;
    const normalized = payloadBase64.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(normalized));
    const rawId = decoded.userId ?? decoded.id ?? decoded.sub;
    const parsed = Number(rawId);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export default function PostDetailPage() {
  const params = useParams<{ postId: string }>();
  const router = useRouter();
  const postId = Number(params?.postId);

  const [post, setPost] = useState<PostDetail | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [commentText, setCommentText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCurrentUser = async () => {
    const fallbackId = decodeUserIdFromToken();
    try {
      const res = await requestCommunity("/api/users/me");
      if (res.ok) {
        const me: CurrentUser = await res.json();
        if (typeof me.id === "number") {
          setCurrentUserId(me.id);
          return;
        }
      }
    } catch {
      // fallback to token payload
    }
    setCurrentUserId(fallbackId);
  };

  const loadPost = async () => {
    if (!Number.isFinite(postId) || postId <= 0) {
      setError("잘못된 게시글 ID입니다.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await requestCommunity(`/api/community/posts/${postId}`);
      if (!res.ok) {
        throw new Error(`게시글 조회 실패 (${res.status})`);
      }
      const data: PostDetail = await res.json();
      setPost(data);
      setEditTitle(data.title);
      setEditContent(data.content);
      setComments(Array.isArray(data.comments) ? data.comments : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "게시글을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentUser();
    loadPost();
  }, [postId]);

  const handleToggleLike = async () => {
    if (!post) return;
    setError(null);
    try {
      const res = await requestCommunity(`/api/community/posts/${post.id}/like`, {
        method: "POST",
      });
      if (!res.ok) {
        throw new Error(`좋아요 처리 실패 (${res.status})`);
      }
      const updated = await res.json();
      setPost((prev) =>
        prev
          ? {
              ...prev,
              likeCount: typeof updated.likeCount === "number" ? updated.likeCount : prev.likeCount,
              liked: typeof updated.liked === "boolean" ? updated.liked : !prev.liked,
            }
          : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "좋아요 처리 중 오류가 발생했습니다.");
    }
  };

  const handleToggleCommentLike = async (commentId: number) => {
    if (!post) return;
    setError(null);
    try {
      const res = await requestCommunity(
        `/api/community/posts/${post.id}/comments/${commentId}/like`,
        { method: "POST" }
      );
      if (!res.ok) {
        throw new Error(`댓글 좋아요 처리 실패 (${res.status})`);
      }
      const updated = await res.json();
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? {
                ...c,
                likeCount: typeof updated.likeCount === "number" ? updated.likeCount : c.likeCount,
                liked: typeof updated.liked === "boolean" ? updated.liked : !c.liked,
              }
            : c
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "댓글 좋아요 처리 중 오류가 발생했습니다.");
    }
  };

  const handleUpdatePost = async () => {
    if (!post) return;
    if (!editTitle.trim() || !editContent.trim()) {
      setError("제목과 내용을 모두 입력해 주세요.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      const res = await requestCommunity(`/api/community/posts/${post.id}`, {
        method: "PATCH",
        body: JSON.stringify({ title: editTitle.trim(), content: editContent.trim() }),
      });
      if (!res.ok) {
        throw new Error(`게시글 수정 실패 (${res.status})`);
      }
      setIsEditing(false);
      setMessage("게시글이 수정되었습니다.");
      await loadPost();
    } catch (err) {
      setError(err instanceof Error ? err.message : "수정 중 오류가 발생했습니다.");
    }
  };

  const handleDeletePost = async () => {
    if (!post) return;
    setError(null);
    try {
      const res = await requestCommunity(`/api/community/posts/${post.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error(`게시글 삭제 실패 (${res.status})`);
      }
      router.push("/community");
    } catch (err) {
      setError(err instanceof Error ? err.message : "삭제 중 오류가 발생했습니다.");
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post || !commentText.trim()) {
      setError("댓글 내용을 입력해 주세요.");
      return;
    }
    setSubmittingComment(true);
    setError(null);
    setMessage(null);
    try {
      const res = await requestCommunity(`/api/community/posts/${post.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: commentText.trim() }),
      });
      if (!res.ok) {
        throw new Error(`댓글 등록 실패 (${res.status})`);
      }
      setCommentText("");
      setMessage("댓글이 등록되었습니다.");
      await loadPost();
    } catch (err) {
      setError(err instanceof Error ? err.message : "댓글 등록 중 오류가 발생했습니다.");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!post) return;
    setError(null);
    setMessage(null);
    try {
      const res = await requestCommunity(
        `/api/community/posts/${post.id}/comments/${commentId}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        throw new Error(`댓글 삭제 실패 (${res.status})`);
      }
      setMessage("댓글이 삭제되었습니다.");
      await loadPost();
    } catch (err) {
      setError(err instanceof Error ? err.message : "댓글 삭제 중 오류가 발생했습니다.");
    }
  };

  const isPostOwner =
    post && currentUserId !== null && typeof post.authorId === "number"
      ? currentUserId === post.authorId
      : Boolean(post?.isMine);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <Link href="/community" className="text-sm text-blue-600 hover:underline">
          ← 목록으로 돌아가기
        </Link>
        <button
          type="button"
          onClick={loadPost}
          className="rounded border px-3 py-1.5 text-sm hover:bg-gray-50"
        >
          새로고침
        </button>
      </div>

      {message && (
        <div className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">불러오는 중...</p>
      ) : !post ? (
        <div className="rounded-xl border bg-white p-6 text-sm text-gray-500">
          게시글을 찾을 수 없습니다.
        </div>
      ) : (
        <>
          <article className="space-y-4 rounded-xl border bg-white p-6 shadow-sm">
            {isEditing ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded border px-3 py-2 text-sm"
                />
                <textarea
                  rows={6}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full rounded border px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleUpdatePost}
                    className="rounded bg-blue-600 px-3 py-1.5 text-xs text-white"
                  >
                    저장
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="rounded border px-3 py-1.5 text-xs"
                  >
                    취소
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <h1 className="text-2xl font-bold">{post.title}</h1>
                  {isPostOwner && (
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="rounded border px-3 py-1 text-xs hover:bg-gray-50"
                      >
                        수정
                      </button>
                      <button
                        type="button"
                        onClick={handleDeletePost}
                        className="rounded border border-red-300 px-3 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        삭제
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                  {post.authorName && <span>작성자: {post.authorName}</span>}
                  {typeof post.viewCount === "number" && <span>조회 {post.viewCount}</span>}
                  <span>좋아요 {post.likeCount ?? 0}</span>
                  <span>댓글 {comments.length}</span>
                </div>

                <div className="whitespace-pre-wrap border-t pt-4 text-sm leading-relaxed text-gray-800">
                  {post.content}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleToggleLike}
                    className={`rounded border px-4 py-1.5 text-sm ${
                      post.liked
                        ? "border-blue-600 bg-blue-50 font-medium text-blue-700"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    좋아요 ({post.likeCount ?? 0})
                  </button>
                </div>
              </>
            )}
          </article>

          <section className="space-y-4 rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">댓글 ({comments.length})</h2>

            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                placeholder="댓글을 입력하세요"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="flex-1 rounded border px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={submittingComment}
                className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submittingComment ? "등록 중..." : "댓글 등록"}
              </button>
            </form>

            {comments.length === 0 ? (
              <p className="text-sm text-gray-500">등록된 댓글이 없습니다.</p>
            ) : (
              <ul className="divide-y">
                {comments.map((comment) => {
                  const isCommentOwner =
                    currentUserId !== null && typeof comment.authorId === "number"
                      ? currentUserId === comment.authorId
                      : Boolean(comment.isMine);
                  return (
                    <li key={comment.id} className="flex items-start justify-between gap-4 py-3">
                      <div className="space-y-1">
                        <div className="text-xs font-medium text-gray-600">
                          {comment.authorName ?? "익명"}
                        </div>
                        <p className="text-sm text-gray-800">{comment.content}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleCommentLike(comment.id)}
                          className={`rounded border px-2.5 py-1 text-xs ${
                            comment.liked
                              ? "border-blue-600 bg-blue-50 font-medium text-blue-700"
                              : "hover:bg-gray-50"
                          }`}
                        >
                          좋아요 ({comment.likeCount ?? 0})
                        </button>
                        {isCommentOwner && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            className="rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                          >
                            삭제
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}