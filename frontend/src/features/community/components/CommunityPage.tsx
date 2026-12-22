"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/shared/api/client";
import { getAccessToken } from "@/shared/lib/auth-token";
import { getMyBasicInfoRequest } from "@/features/settings/api";
import {
  StockTagSelector,
  type StockTagItem,
} from "@/features/community/components/StockTagSelector";

type CommunityCategory =
  | "일반"
  | "종목 분석"
  | "시장 전망"
  | "포트폴리오 공유"
  | "질문 · 토론";

interface PostItem {
  id: number | string;
  title: string;
  content: string;
  category?: CommunityCategory;
  tags?: string[];
  authorName?: string;
  authorId?: number;
  viewCount?: number;
  likeCount?: number;
  commentCount?: number;
  createdAt?: string;
}

const CATEGORIES: CommunityCategory[] = [
  "일반",
  "종목 분석",
  "시장 전망",
  "포트폴리오 공유",
  "질문 · 토론",
];

const PAGE_SIZE = 10;

function parseTagToItem(tag: string): StockTagItem {
  const trimmed = tag.trim();
  const match = trimmed.match(/^(.*?)\s+(\d{6})$/);
  if (match) {
    return { name: match[1].trim(), code: match[2] };
  }
  return { name: trimmed, code: trimmed };
}

function formatTagItem(item: StockTagItem): string {
  return `${item.name} ${item.code}`.trim();
}

export default function CommunityPage() {
  const router = useRouter();
  const editorRef = useRef<HTMLTextAreaElement | null>(null);

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  const [tab, setTab] = useState<"all" | "hot">("all");
  const [selectedCategory, setSelectedCategory] = useState<"전체" | CommunityCategory>("전체");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [composerOpen, setComposerOpen] = useState(false);

  const [category, setCategory] = useState<CommunityCategory>("일반");
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "삼성전자 005930",
    "SK하이닉스 000660",
  ]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [editCategory, setEditCategory] = useState<CommunityCategory>("일반");
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedTagItems = useMemo(
    () => selectedTags.map(parseTagToItem),
    [selectedTags]
  );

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
      if (!getAccessToken() || getAccessToken() === token) {
        setCurrentUserId(null);
      }
    }
  };

  const loadPosts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/v1/community/posts");
      if (!res.ok) {
        throw new Error(`목록 조회 실패 (${res.status})`);
      }
      const data = await res.json();
      const list: PostItem[] = Array.isArray(data)
        ? data
        : data.content ?? data.posts ?? data.items ?? [];
      setPosts(list);
    } catch (err) {
      setPosts([]);
      setError(err instanceof Error ? err.message : "게시글 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCurrentUser();
    void loadPosts();
  }, []);

  const insertFormat = (prefix: string, suffix = "") => {
    const el = editorRef.current;
    if (!el) return;
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const picked = content.slice(start, end) || "텍스트";
    const next = `${content.slice(0, start)}${prefix}${picked}${suffix}${content.slice(end)}`;
    setContent(next.slice(0, 3000));
  };

  const handleTagsChange = (nextItems: StockTagItem[]) => {
    if (nextItems.length > 3) {
      setError("관련 종목 태그는 최대 3개까지 지정할 수 있습니다.");
      return;
    }
    setError(null);
    setSelectedTags(nextItems.map(formatTagItem));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!title.trim() || !content.trim()) {
      setError("제목과 내용을 모두 입력해 주세요.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch("/api/v1/community/posts", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          category,
          tags: selectedTags,
        }),
      });
      if (!res.ok) {
        throw new Error(`게시글 등록 실패 (${res.status})`);
      }
      setTitle("");
      setContent("");
      setCategory("일반");
      setComposerOpen(false);
      setMessage("게시글이 등록되었습니다.");
      await loadPosts();
      setCurrentPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "등록 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (post: PostItem) => {
    setEditingId(post.id);
    setEditCategory(post.category ?? "일반");
    setEditTitle(post.title);
    setEditContent(post.content);
    setMessage(null);
    setError(null);
  };

  const handleUpdate = async (id: number | string) => {
    if (!editTitle.trim() || !editContent.trim()) {
      setError("수정할 제목과 내용을 입력해 주세요.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch(`/api/v1/community/posts/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: editTitle.trim(),
          content: editContent.trim(),
          category: editCategory,
        }),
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

  const handleDelete = async (id: number | string) => {
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch(`/api/v1/community/posts/${id}`, {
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

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (tab === "hot" && (post.likeCount ?? 0) < 20) return false;
      if (selectedCategory !== "전체" && post.category && post.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        post.title,
        post.content,
        post.category ?? "",
        post.authorName ?? "",
        ...(post.tags ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [posts, tab, selectedCategory, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [tab, selectedCategory, searchQuery]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const pagedPosts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredPosts.slice(start, start + PAGE_SIZE);
  }, [filteredPosts, currentPage]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            투자 커뮤니티
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            종목 분석 의견과 시장 인사이트를 자유롭게 공유하고 댓글로 토론하세요.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void loadCurrentUser();
              void loadPosts();
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            새로고침
          </button>
          <button
            type="button"
            onClick={() => setComposerOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            <span className="material-symbols-outlined text-[18px]">edit_square</span>
            {composerOpen ? "작성 닫기" : "게시글 작성"}
          </button>
        </div>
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

      {composerOpen && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-3"
        >
          <div className="space-y-4 lg:col-span-2">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-800">카테고리</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      category === item
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <StockTagSelector
              selected={selectedTagItems}
              onChange={handleTagsChange}
              maxCount={3}
            />

            <input
              type="text"
              placeholder="핵심 논점이나 종목이 잘 드러나는 제목을 입력하세요"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
            />

            <div className="overflow-hidden rounded-lg border border-slate-300 focus-within:border-blue-600">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => insertFormat("**", "**")}
                    className="rounded px-2 py-0.5 font-bold hover:bg-slate-200"
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormat("*", "*")}
                    className="rounded px-2 py-0.5 italic hover:bg-slate-200"
                  >
                    I
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormat("\n- ")}
                    className="rounded px-2 py-0.5 hover:bg-slate-200"
                  >
                    목록
                  </button>
                </div>
                <span className="text-slate-400">{content.length} / 3,000자</span>
              </div>
              <textarea
                ref={editorRef}
                rows={6}
                maxLength={3000}
                placeholder="실적 수치, 공시 내용, 산업 동향 등 투자 판단의 근거를 구체적으로 작성해 주세요."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full resize-y px-3.5 py-3 text-sm outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? "등록 중..." : "게시글 등록"}
              </button>
            </div>
          </div>

          <aside className="h-fit rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h2 className="text-sm font-bold text-slate-900">건강한 투자 토론 가이드</h2>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600">
              <li>✓ 공시 자료, 분기 실적, 산업 지표 등 확인 가능한 근거를 남겨주세요.</li>
              <li>✓ 관련 종목 태그를 지정하면 해당 종목 페이지에서도 글을 모아볼 수 있습니다.</li>
              <li>✕ 매수·매도 리딩, 허위 사실 유포, 타인 비방은 제재 대상입니다.</li>
            </ul>
          </aside>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setTab("all")}
              className={`border-b-2 py-3.5 text-sm font-semibold transition ${
                tab === "all"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              전체글
            </button>
            <button
              type="button"
              onClick={() => setTab("hot")}
              className={`inline-flex items-center gap-1 border-b-2 py-3.5 text-sm font-semibold transition ${
                tab === "hot"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">
                local_fire_department
              </span>
              추천글
            </button>
          </div>
          <span className="py-2 text-xs text-slate-400">좋아요 20개 이상 인기 게시글</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex flex-wrap gap-2">
            {(["전체", ...CATEGORIES] as const).map((item) => {
              const active = selectedCategory === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSelectedCategory(item)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchQuery(searchInput.trim());
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  const next = e.target.value;
                  setSearchInput(next);
                  if (next.trim() === "" && searchQuery !== "") {
                    setSearchQuery("");
                  }
                }}
                placeholder="제목, 내용, 종목 태그 검색"
                className="w-52 rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-blue-600"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                검색
              </button>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setSearchQuery("");
                  }}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                >
                  초기화
                </button>
              )}
            </form>
            <span className="text-xs text-slate-500">
              {selectedCategory === "전체" ? "전체글" : selectedCategory} {filteredPosts.length}개
            </span>
          </div>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">불러오는 중...</p>
        ) : filteredPosts.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            {searchQuery
              ? `"${searchQuery}"에 대한 검색 결과가 없습니다.`
              : "등록된 게시글이 없습니다."}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {pagedPosts.map((post) => {
              const isOwner = canModifyPost(post);
              const isHot = (post.likeCount ?? 0) >= 20;

              return (
                <article
                  key={post.id}
                  onClick={() => {
                    if (editingId !== post.id) {
                      router.push(`/community/${post.id}`);
                    }
                  }}
                  className={`space-y-2 px-5 py-4 transition ${
                    editingId === post.id ? "bg-slate-50" : "cursor-pointer hover:bg-slate-50"
                  }`}
                >
                  {editingId === post.id ? (
                    <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as CommunityCategory)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      >
                        {CATEGORIES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                      <textarea
                        rows={3}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdate(post.id)}
                          className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white"
                        >
                          저장
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs"
                        >
                          취소
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          {isHot && (
                            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-600">
                              추천
                            </span>
                          )}
                          {post.category && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              {post.category}
                            </span>
                          )}
                          <Link
                            href={`/community/${post.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="truncate text-sm font-semibold text-slate-900 hover:underline"
                          >
                            {post.title}
                          </Link>
                        </div>

                        {isOwner && (
                          <div className="flex shrink-0 gap-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => startEdit(post)}
                              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs hover:bg-slate-50"
                            >
                              수정
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(post.id)}
                              className="rounded border border-rose-300 bg-white px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50"
                            >
                              삭제
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="line-clamp-1 text-xs text-slate-500">{post.content}</p>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <div className="flex items-center gap-3">
                          {post.authorName && <span>{post.authorName}</span>}
                          {post.createdAt && <span>{post.createdAt}</span>}
                        </div>
                        <div className="flex items-center gap-3">
                          {typeof post.viewCount === "number" && (
                            <span>조회 {post.viewCount}</span>
                          )}
                          <span className="inline-flex items-center gap-1 font-medium text-blue-600">
                            <span className="material-symbols-outlined text-[15px]">
                              thumb_up
                            </span>
                            {post.likeCount ?? 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="material-symbols-outlined text-[15px]">
                              chat_bubble_outline
                            </span>
                            {post.commentCount ?? 0}
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {filteredPosts.length > PAGE_SIZE && (
        <div className="flex items-center justify-center gap-1.5 pt-1">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            이전
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
            <button
              key={pageNum}
              type="button"
              onClick={() => setCurrentPage(pageNum)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                currentPage === pageNum
                  ? "bg-blue-600 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {pageNum}
            </button>
          ))}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            다음
          </button>
        </div>
      )}
    </div>
  );
}