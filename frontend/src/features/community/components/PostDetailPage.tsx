"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/shared/api/client";
import { getAccessToken } from "@/shared/lib/auth-token";
import { getMyBasicInfoRequest } from "@/features/settings/api";

interface CommentItem {
  id: number | string;
  content: string;
  authorName?: string;
  authorId?: number;
  createdAt?: string;
}

interface PostDetail {
  id: number | string;
  title: string;
  content: string;
  category?: string;
  tags?: string[];
  authorName?: string;
  authorId?: number;
  viewCount?: number;
  likeCount?: number;
  liked?: boolean;
  createdAt?: string;
  comments?: CommentItem[];
}

interface Props {
  postId?: string;
}

export default function PostDetailPage({ postId }: Props) {
  const router = useRouter();
  const [post, setPost] = useState<PostDetail | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  const [editingPost, setEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const [commentInput, setCommentInput] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<number | string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");

  const [loading, setLoading] = useState(true);
  const [liking, setLiking] = useState(false);
  const [savingPost, setSavingPost] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [busyCommentId, setBusyCommentId] = useState<number | string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadCurrentUser = async () => {
    const token = getAccessToken();
    if (!token) {
      setCurrentUserId(null);
      return;
    }
    try {
      const me = await getMyBasicInfoRequest();
      if (getAccessToken() === token) {
        setCurrentUserId(typeof me.id === "number" ? me.id : null);
      }
    } catch {
      setCurrentUserId(null);
    }
  };

  const loadDetail = async () => {
    if (!postId || postId === "undefined") {
      setPost(null);
      setComments([]);
      setLoading(false);
      setError("잘못된 게시글 경로입니다.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/v1/community/posts/${postId}`);
      if (!res.ok) {
        throw new Error(`게시글 조회 실패 (${res.status})`);
      }
      const data: PostDetail = await res.json();
      setPost(data);
      setEditTitle(data.title ?? "");
      setEditContent(data.content ?? "");

      if (Array.isArray(data.comments)) {
        setComments(data.comments);
      } else {
        const cRes = await apiFetch(`/api/v1/community/posts/${postId}/comments`);
        if (cRes.ok) {
          const cData = await cRes.json();
          setComments(Array.isArray(cData) ? cData : cData.content ?? cData.items ?? []);
        } else {
          setComments([]);
        }
      }
    } catch (err) {
      setPost(null);
      setError(err instanceof Error ? err.message : "게시글을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!postId || postId === "undefined") {
      setPost(null);
      setComments([]);
      setLoading(false);
      setError("잘못된 게시글 경로입니다.");
      return;
    }
    loadCurrentUser();
    loadDetail();
  }, [postId]);

  const isPostOwner =
    currentUserId !== null &&
    typeof post?.authorId === "number" &&
    currentUserId === post.authorId;

  const handleToggleLike = async () => {
    if (!post || liking) return;
    setLiking(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/v1/community/posts/${post.id}/like`, {
        method: "POST",
      });
      if (!res.ok) {
        throw new Error(`추천 처리 실패 (${res.status})`);
      }
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "추천 처리 중 오류가 발생했습니다.");
    } finally {
      setLiking(false);
    }
  };

  const handleUpdatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post || savingPost) return;
    if (!editTitle.trim() || !editContent.trim()) {
      setError("제목과 내용을 모두 입력해 주세요.");
      return;
    }
    setSavingPost(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch(`/api/v1/community/posts/${post.id}`, {
        method: "PUT",
        body: JSON.stringify({ title: editTitle.trim(), content: editContent.trim() }),
      });
      if (!res.ok) {
        throw new Error(`수정 실패 (${res.status})`);
      }
      setEditingPost(false);
      setMessage("게시글이 수정되었습니다.");
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "수정 중 오류가 발생했습니다.");
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeletePost = async () => {
    if (!post || deletingPost) return;
    setDeletingPost(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/v1/community/posts/${post.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error(`삭제 실패 (${res.status})`);
      }
      router.push("/community");
    } catch (err) {
      setError(err instanceof Error ? err.message : "삭제 중 오류가 발생했습니다.");
      setDeletingPost(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post || submittingComment) return;
    if (!commentInput.trim()) {
      setError("댓글 내용을 입력해 주세요.");
      return;
    }
    setSubmittingComment(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/v1/community/posts/${post.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: commentInput.trim() }),
      });
      if (!res.ok) {
        throw new Error(`댓글 등록 실패 (${res.status})`);
      }
      setCommentInput("");
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "댓글 등록 중 오류가 발생했습니다.");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleSaveCommentEdit = async (commentId: number | string) => {
    if (!post || busyCommentId !== null) return;
    if (!editingCommentText.trim()) {
      setError("수정할 댓글 내용을 입력해 주세요.");
      return;
    }
    setBusyCommentId(commentId);
    setError(null);
    try {
      const res = await apiFetch(
        `/api/v1/community/posts/${post.id}/comments/${commentId}`,
        {
          method: "PUT",
          body: JSON.stringify({ content: editingCommentText.trim() }),
        }
      );
      if (!res.ok) {
        throw new Error(`댓글 수정 실패 (${res.status})`);
      }
      setEditingCommentId(null);
      setEditingCommentText("");
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "댓글 수정 중 오류가 발생했습니다.");
    } finally {
      setBusyCommentId(null);
    }
  };

  const handleDeleteComment = async (commentId: number | string) => {
    if (!post || busyCommentId !== null) return;
    setBusyCommentId(commentId);
    setError(null);
    try {
      const res = await apiFetch(
        `/api/v1/community/posts/${post.id}/comments/${commentId}`,
        {
          method: "DELETE",
        }
      );
      if (!res.ok) {
        throw new Error(`댓글 삭제 실패 (${res.status})`);
      }
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "댓글 삭제 중 오류가 발생했습니다.");
    } finally {
      setBusyCommentId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 text-sm text-slate-500">
        불러오는 중...
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}
        <Link
          href="/community"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          ← 커뮤니티 목록으로
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/community"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          커뮤니티 목록으로
        </Link>

        {isPostOwner && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={savingPost || deletingPost}
              onClick={() => {
                setEditTitle(post.title ?? "");
                setEditContent(post.content ?? "");
                setEditingPost((prev) => !prev);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              수정
            </button>
            <button
              type="button"
              disabled={savingPost || deletingPost}
              onClick={handleDeletePost}
              className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
            >
              {deletingPost ? "삭제 중..." : "삭제"}
            </button>
          </div>
        )}
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      <article className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        {editingPost ? (
          <form onSubmit={handleUpdatePost} className="space-y-3">
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
            <textarea
              rows={8}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={savingPost}
                onClick={() => setEditingPost(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={savingPost}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {savingPost ? "저장 중..." : "저장"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-2">
                {post.category && (
                  <span className="rounded-md bg-blue-50 px-2.5 py-1 font-semibold text-blue-600">
                    {post.category}
                  </span>
                )}
                {(post.tags ?? []).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-600"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <span>
                조회 {post.viewCount ?? 0}
                {post.createdAt ? ` · ${post.createdAt}` : ""}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900">{post.title}</h1>

            <div className="flex items-center justify-between border-y border-slate-100 py-3.5">
              <div className="text-sm font-semibold text-slate-900">
                {post.authorName ?? "작성자"}
              </div>
              <button
                type="button"
                disabled={liking}
                onClick={handleToggleLike}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${
                  post.liked
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-blue-200 bg-blue-50/60 text-blue-600 hover:bg-blue-100"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">thumb_up</span>
                추천 {post.likeCount ?? 0}
              </button>
            </div>

            <div className="whitespace-pre-line text-sm leading-7 text-slate-800">
              {post.content}
            </div>
          </>
        )}
      </article>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">댓글 {comments.length}</h2>
          <span className="text-xs text-slate-400">최신순</span>
        </div>

        <div className="divide-y divide-slate-100">
          {comments.length === 0 ? (
            <p className="py-4 text-sm text-slate-400">아직 댓글이 없습니다.</p>
          ) : (
            comments.map((comment) => {
              const isCommentOwner =
                currentUserId !== null &&
                typeof comment.authorId === "number" &&
                currentUserId === comment.authorId;
              const isRowBusy = busyCommentId === comment.id;

              return (
                <div key={comment.id} className="space-y-1.5 py-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">
                      {comment.authorName ?? "회원"}
                    </span>
                    <div className="flex items-center gap-2 text-slate-400">
                      {comment.createdAt && <span>{comment.createdAt}</span>}
                      {isCommentOwner && (
                        <>
                          <button
                            type="button"
                            disabled={busyCommentId !== null}
                            onClick={() => {
                              setEditingCommentId(comment.id);
                              setEditingCommentText(comment.content);
                            }}
                            className="text-slate-600 hover:underline disabled:opacity-50"
                          >
                            수정
                          </button>
                          <button
                            type="button"
                            disabled={busyCommentId !== null}
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-rose-500 hover:underline disabled:opacity-50"
                          >
                            {isRowBusy ? "처리 중..." : "삭제"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {editingCommentId === comment.id ? (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={editingCommentText}
                        onChange={(e) => setEditingCommentText(e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => handleSaveCommentEdit(comment.id)}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        {isRowBusy ? "저장 중..." : "저장"}
                      </button>
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => {
                          setEditingCommentId(null);
                          setEditingCommentText("");
                        }}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs disabled:opacity-50"
                      >
                        취소
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-700">{comment.content}</p>
                  )}
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleAddComment} className="flex gap-2.5 pt-2">
          <input
            type="text"
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            placeholder="종목 분석에 대한 의견을 남겨보세요..."
            className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={submittingComment}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submittingComment ? "등록 중..." : "댓글 등록"}
          </button>
        </form>
      </section>
    </div>
  );
}