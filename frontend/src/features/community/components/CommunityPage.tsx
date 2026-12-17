"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

interface PostItem {
  id: number;
  title: string;
  content: string;
  authorName?: string;
  authorId?: number;
  viewCount?: number;
  likeCount?: number;
  commentCount?: number;
  createdAt?: string;
}

interface CurrentUser {
  id: number;
  username?: string;
  nickname?: string;
  name?: string;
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

export default function CommunityPage() {
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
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
      // fallback to token payload if /api/users/me is unavailable
    }
    setCurrentUserId(fallbackId);
  };

  const loadPosts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await requestCommunity("/api/community/posts");
      if (!res.ok) {
        throw new Error(`목록 조회 실패 (${res.status})`);
      }
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.content ?? data.posts ?? [];
      setPosts(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "게시글 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentUser();
    loadPosts();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError("제목과 내용을 모두 입력해 주세요.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      const res = await requestCommunity("/api/community/posts", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), content: content.trim() }),
      });
      if (!res.ok) {
        throw new Error(`게시글 등록 실패 (${res.status})`);
      }
      setTitle("");
      setContent("");
      setMessage("게시글이 등록되었습니다.");
      await loadPosts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "등록 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (post: PostItem) => {
    setEditingId(post.id);
    setEditTitle(post.title);
    setEditContent(post.content);
    setMessage(null);
    setError(null);
  };

  const handleUpdate = async (id: number) => {
    if (!editTitle.trim() || !editContent.trim()) {
      setError("수정할 제목과 내용을 입력해 주세요.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      const res = await requestCommunity(`/api/community/posts/${id}`, {
        method: "PUT",
        body: JSON.stringify({ title: editTitle.trim(), content: editContent.trim() }),
      });
      if (!res.ok) {
        throw new Error(`게시글 수정 실패 (${res.status})`);
      }
      setEditingId(null);
      setMessage("게시글이 수정되었습니다.");
      await loadPosts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "수정 중 오류가 발생했습니다.");
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    setMessage(null);
    try {
      const res = await requestCommunity(`/api/community/posts/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error(`게시글 삭제 실패 (${res.status})`);
      }
      setMessage("게시글이 삭제되었습니다.");
      await loadPosts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "삭제 중 오류가 발생했습니다.");
    }
  };

  const canModifyPost = (post: PostItem) => {
    if (currentUserId === null || typeof post.authorId !== "number") {
      return false;
    }
    return currentUserId === post.authorId;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">커뮤니티</h1>
        <button
          type="button"
          onClick={() => {
            loadCurrentUser();
            loadPosts();
          }}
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

      <form onSubmit={handleCreate} className="space-y-3 rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">새 글 작성</h2>
        <input
          type="text"
          placeholder="제목을 입력하세요"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
        />
        <textarea
          placeholder="내용을 입력하세요"
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? "등록 중..." : "게시글 등록"}
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">게시글 목록</h2>
        {loading ? (
          <p className="text-sm text-gray-500">불러오는 중...</p>
        ) : posts.length === 0 ? (
          <p className="rounded-xl border bg-white p-6 text-center text-sm text-gray-500">
            등록된 게시글이 없습니다.
          </p>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => {
              const isOwner = canModifyPost(post);
              return (
                <article key={post.id} className="space-y-2 rounded-xl border bg-white p-4 shadow-sm">
                  {editingId === post.id ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded border px-3 py-1.5 text-sm"
                      />
                      <textarea
                        rows={3}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full rounded border px-3 py-1.5 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdate(post.id)}
                          className="rounded bg-blue-600 px-3 py-1 text-xs text-white"
                        >
                          저장
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded border px-3 py-1 text-xs"
                        >
                          취소
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-4">
                        <Link
                          href={`/community/${post.id}`}
                          className="text-base font-semibold hover:underline"
                        >
                          {post.title}
                        </Link>
                        {isOwner && (
                          <div className="flex shrink-0 gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(post)}
                              className="rounded border px-2.5 py-1 text-xs hover:bg-gray-50"
                            >
                              수정
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(post.id)}
                              className="rounded border border-red-300 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                            >
                              삭제
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="line-clamp-2 text-sm text-gray-700">{post.content}</p>
                      <div className="flex gap-4 text-xs text-gray-500">
                        {post.authorName && <span>작성자: {post.authorName}</span>}
                        {typeof post.viewCount === "number" && <span>조회 {post.viewCount}</span>}
                        {typeof post.likeCount === "number" && <span>좋아요 {post.likeCount}</span>}
                        {typeof post.commentCount === "number" && <span>댓글 {post.commentCount}</span>}
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
} 