"use client";

import { FormEvent, useEffect, useState } from "react";
import { createPostRequest, getPostsRequest } from "../api";
import type { PostSummary } from "../types";
import PostDetailPage from "./PostDetailPage";

function formatDate(dateValue?: string): string {
  if (!dateValue) {
    return "-";
  }
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }
  return parsed.toLocaleString("ko-KR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CommunityPage() {
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  async function loadPosts() {
    setIsLoading(true);
    setListError(null);
    try {
      const list = await getPostsRequest();
      setPosts(list);
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : "게시글 목록을 불러오지 못했습니다."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!title.trim()) {
      setFormError("제목을 입력해 주세요.");
      return;
    }
    if (!content.trim()) {
      setFormError("내용을 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      await createPostRequest({
        title: title.trim(),
        content: content.trim(),
      });
      setTitle("");
      setContent("");
      setFormSuccess("게시글이 등록되었습니다.");
      await loadPosts();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "게시글 작성에 실패했습니다."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (selectedPostId !== null) {
    return (
      <PostDetailPage
        postId={selectedPostId}
        onBack={() => {
          setSelectedPostId(null);
          loadPosts();
        }}
      />
    );
  }

  return (
    <main>
      <h1>커뮤니티</h1>

      <section aria-label="새 게시글 작성">
        <h2>새 글 작성</h2>
        <form onSubmit={handleCreateSubmit}>
          <div>
            <label htmlFor="post-title">제목</label>
            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="제목을 입력하세요"
            />
          </div>

          <div>
            <label htmlFor="post-content">내용</label>
            <textarea
              id="post-content"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="내용을 입력하세요"
            />
          </div>

          {formError && <p role="alert">{formError}</p>}
          {formSuccess && <p>{formSuccess}</p>}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "등록 중..." : "게시글 등록"}
          </button>
        </form>
      </section>

      <section aria-label="게시글 목록">
        <h2>게시글 목록</h2>
        <button type="button" onClick={loadPosts} disabled={isLoading}>
          새로고침
        </button>

        {isLoading && <p>게시글을 불러오는 중...</p>}
        {!isLoading && listError && <p role="alert">{listError}</p>}

        {!isLoading && !listError && posts.length === 0 && (
          <p>등록된 게시글이 없습니다.</p>
        )}

        {!isLoading && !listError && posts.length > 0 && (
          <ul>
            {posts.map((post) => (
              <li key={post.id}>
                <button
                  type="button"
                  onClick={() => setSelectedPostId(post.id)}
                >
                  <strong>{post.title}</strong>
                </button>
                <div>
                  <span>작성자: {post.authorNickname}</span>
                  <span> · 조회 {post.viewCount}</span>
                  <span> · 좋아요 {post.likeCount}</span>
                  <span> · 댓글 {post.commentCount}</span>
                  <span> · {formatDate(post.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}