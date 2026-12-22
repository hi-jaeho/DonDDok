"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/shared/api/client";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import { getMyPortfolio } from "@/features/portfolio/api";
import type { PortfolioResponse } from "@/features/portfolio/types";
import PostCategoryFields from "./PostCategoryFields";
import RelatedStockTagsField from "./RelatedStockTagsField";
import PortfolioSharePreview from "./PortfolioSharePreview";
import type { PortfolioScope, PostCategory, StockTag } from "../types";
import { backLink, errorBanner, field, panel, primaryButton, secondaryButton } from "./communityStyles";

export default function CommunityWritePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<PostCategory>("GENERAL");
  const [scope, setScope] = useState<PortfolioScope>("HOLDINGS");
  const [stockTags, setStockTags] = useState<StockTag[]>([]);
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const sharing = category === "PORTFOLIO_SHARE";

  useEffect(() => {
    if (!sharing) return;
    let active = true;
    getMyPortfolio().then((data) => {
      if (active) setPortfolio(data);
    }).catch(() => {
      if (active) setPreviewError(true);
    });
    return () => { active = false; };
  }, [sharing]);

  function selectCategory(value: PostCategory) {
    setCategory(value);
    if (value !== category) {
      setPortfolio(null);
      setPreviewError(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !content.trim() || submitting || (sharing && portfolio?.hasHoldings === false)) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await apiFetch("/api/v1/community/posts", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(), content: content.trim(), category,
          stockTagIds: stockTags.map((tag) => tag.stockId),
          portfolioScope: sharing ? scope : undefined,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "게시글을 등록하지 못했습니다.");
      router.push(`/community/${payload.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "게시글을 등록하지 못했습니다.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 text-ink">
      <header className="space-y-2">
        <Link href="/community" className={backLink}><LayoutIcon name="arrow_back" /> 커뮤니티 목록으로</Link>
        <h1 className="text-[28px] font-bold leading-9 tracking-tight">게시글 작성</h1>
        <p className="text-sm text-ink-secondary">종목 분석과 시장 인사이트를 공유해 보세요.</p>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <form onSubmit={submit} className={`${panel} flex min-w-0 flex-col gap-5 p-5 sm:p-6 lg:col-span-8`}>
          <PostCategoryFields category={category} scope={scope}
            onCategoryChange={selectCategory} onScopeChange={setScope} />
          {sharing && (
            <div className="space-y-2 text-sm text-ink-secondary" aria-live="polite">
              {portfolio?.hasHoldings ? (
                <PortfolioSharePreview portfolio={portfolio} scope={scope} />
              ) : portfolio ? (
                <p>공유하려면 <Link href="/portfolio" className="font-semibold text-primary underline">내 포트폴리오</Link>에 보유 종목을 먼저 등록해 주세요.</p>
              ) : (
                <p>{previewError ? "미리보기를 불러오지 못했습니다. 등록할 때 보유 종목을 다시 확인합니다." : "보유 종목을 확인하는 중..."}</p>
              )}
            </div>
          )}
          <RelatedStockTagsField tags={stockTags} onChange={setStockTags} />
          <label className="flex flex-col gap-2 text-sm font-semibold">
            제목
            <input className={`${field} font-normal`} required maxLength={120} placeholder="제목을 입력하세요"
              value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className="flex flex-col gap-2 text-sm font-semibold">
            본문
            <textarea className={`${field} font-normal`} required rows={10} placeholder="내용을 입력하세요"
              value={content} onChange={(event) => setContent(event.target.value)} />
          </label>
          {error && <p className={errorBanner} role="alert">{error}</p>}
          <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
            <Link href="/community" className={secondaryButton}>취소</Link>
            <button type="submit" className={primaryButton} disabled={submitting || !title.trim() || !content.trim() || (sharing && portfolio?.hasHoldings === false)}>
              <LayoutIcon name="send" /> {submitting ? "등록 중..." : "게시글 등록"}
            </button>
          </div>
        </form>
        <aside className={`${panel} space-y-3 p-5 sm:p-6 lg:col-span-4`}>
          <h2 className="font-semibold">건강한 투자 토론 가이드</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-ink-secondary">
            <li>공시나 실적처럼 확인할 수 있는 근거를 함께 남겨주세요.</li>
            <li>다른 사람의 의견을 존중하고 비방이나 허위 정보 게시를 삼가 주세요.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
