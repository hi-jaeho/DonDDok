"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/shared/api/client";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import { postCategories, type PostCategory } from "../types";
import { errorBanner, field, formatCommunityDate, panel, primaryButton } from "./communityStyles";

type PostItem = {
  id: number;
  title: string;
  category: PostCategory;
  authorNickname: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  createdAt: string;
};

const RECOMMENDED_LIKES = 20;

export default function CommunityPage() {
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [category, setCategory] = useState("");
  const [recommendedOnly, setRecommendedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadPosts() {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch("/api/v1/community/posts");
      if (!response.ok) throw new Error(`목록 조회 실패 (${response.status})`);
      setPosts(await response.json());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "게시글 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadPosts(); }, []);

  const visiblePosts = posts.filter((post) =>
    (!recommendedOnly || post.likeCount >= RECOMMENDED_LIKES)
      && (!category || (postCategories[post.category] ? post.category : "GENERAL") === category)
  );

  return (
    <div className="flex flex-col gap-6 text-ink">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold leading-9 tracking-tight">투자 커뮤니티</h1>
          <p className="mt-1 text-sm text-ink-secondary">종목 분석과 시장에 대한 의견을 공유하고 댓글로 토론하세요.</p>
        </div>
        <Link href="/community/write" className={primaryButton}>
          <LayoutIcon name="edit_square" /> 게시글 작성
        </Link>
      </header>

      <section aria-label="커뮤니티 게시글" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-border">
          <div className="flex gap-5" role="group" aria-label="게시글 보기">
            {[false, true].map((recommended) => (
              <button key={String(recommended)} type="button" aria-pressed={recommendedOnly === recommended}
                onClick={() => setRecommendedOnly(recommended)}
                className={`inline-flex items-center gap-1.5 border-b-2 pb-3 pt-1 text-sm font-semibold hover:text-primary ${recommendedOnly === recommended ? "border-primary text-primary" : "border-transparent text-ink-secondary"}`}>
                {recommended && <LayoutIcon name="workspace_premium" />}
                {recommended ? "추천글" : "전체글"}
              </button>
            ))}
          </div>
          <p className="pb-3 text-xs text-ink-secondary">좋아요 {RECOMMENDED_LIKES}개 이상 인기 게시글</p>
        </div>

        <select className={`${field} max-w-48`} aria-label="카테고리 필터" value={category}
          onChange={(event) => setCategory(event.target.value)}>
          <option value="">모든 카테고리</option>
          {Object.entries(postCategories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>

        {loading ? <p role="status" className={`${panel} p-6 text-sm text-ink-secondary`}>게시글을 불러오는 중...</p> : error ? (
          <div className={errorBanner} role="alert">
            {error} <button type="button" className="ml-2 font-semibold underline" onClick={loadPosts}>다시 시도</button>
          </div>
        ) : (
          <>
            <p className="text-right text-xs tabular-nums text-ink-secondary">{recommendedOnly ? "추천글" : "전체글"} {visiblePosts.length}개</p>
            {visiblePosts.length === 0 ? (
              <p className={`${panel} p-8 text-center text-sm text-ink-secondary`}>
                {category ? "이 카테고리에 표시할 글이 없습니다." : recommendedOnly ? "아직 추천글이 없습니다." : "등록된 게시글이 없습니다."}
              </p>
            ) : (
              <ul className={`${panel} divide-y divide-border overflow-hidden`}>
                {visiblePosts.map((post) => (
                  <li key={post.id}>
                    <Link href={`/community/${post.id}`} className="flex flex-col gap-2 px-4 py-4 hover:bg-surface-subtle focus-visible:bg-primary-tint sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
                      <div className="flex min-w-0 items-start gap-2">
                        {post.likeCount >= RECOMMENDED_LIKES && (
                          <span className="shrink-0 rounded-full bg-primary-tint px-2 py-0.5 text-xs font-semibold text-primary">추천</span>
                        )}
                        <span className="shrink-0 rounded-full bg-surface-subtle px-2 py-0.5 text-xs text-ink-secondary">
                          {postCategories[post.category] ?? postCategories.GENERAL}
                        </span>
                        <h2 className="min-w-0 break-words text-sm font-semibold">{post.title}</h2>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-ink-secondary lg:shrink-0">
                        <span>{post.authorNickname || "익명"}</span>
                        <time dateTime={post.createdAt}>{formatCommunityDate(post.createdAt)}</time>
                        <span>조회 {post.viewCount}</span>
                        <span>추천 {post.likeCount}</span>
                        <span>댓글 {post.commentCount}</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
