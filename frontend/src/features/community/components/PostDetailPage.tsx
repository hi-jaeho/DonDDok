"use client";

import { apiFetch } from "@/shared/api/client";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import PostCategoryFields from "./PostCategoryFields";
import RelatedStockTagsField from "./RelatedStockTagsField";
import PortfolioSnapshotCard from "./PortfolioSnapshotCard";
import { postCategories, type PortfolioScope, type PortfolioSnapshot, type PostCategory, type StockTag } from "../types";
import { backLink, errorBanner, field, formatCommunityDate, panel, primaryButton, secondaryButton } from "./communityStyles";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

interface CommentItem {
  id: number;
  content: string;
  authorNickname?: string;
  authorId?: number;
  likeCount?: number;
  liked?: boolean;
  mine?: boolean;
  createdAt?: string;
}

interface PostDetail {
  id: number;
  title: string;
  category: PostCategory;
  portfolioSnapshot: PortfolioSnapshot | null;
  stockTags?: StockTag[];
  content: string;
  authorNickname?: string;
  authorId?: number;
  viewCount?: number;
  likeCount?: number;
  likedByMe?: boolean;
  mine?: boolean;
  createdAt?: string;
  comments?: CommentItem[];
}

export default function PostDetailPage() {
  const params = useParams<{ postId: string }>();
  const router = useRouter();
  const postId = Number(params?.postId);

  const [post, setPost] = useState<PostDetail | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentText, setCommentText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [category, setCategory] = useState<PostCategory>("GENERAL");
  const [scope, setScope] = useState<PortfolioScope>("HOLDINGS");
  const [stockTags, setStockTags] = useState<StockTag[]>([]);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPost = async () => {
    if (!Number.isFinite(postId) || postId <= 0) {
      setError("잘못된 게시글 ID입니다.");
      setLoading(false);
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
    loadPost();
  }, [postId]);

  const handleToggleLike = async () => {
    if (!post) return;
    setError(null);
    try {
      const res = await apiFetch(`/api/v1/community/posts/${post.id}/like`, {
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
              likedByMe: updated.liked,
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
      const res = await apiFetch(
        `/api/v1/community/posts/${post.id}/comments/${commentId}/like`,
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
      const res = await apiFetch(`/api/v1/community/posts/${post.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: editTitle.trim(), content: editContent.trim(), category,
          stockTagIds: stockTags.map((tag) => tag.stockId),
          portfolioScope: category === "PORTFOLIO_SHARE" ? scope : undefined,
        }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        throw new Error(payload?.message ?? "게시글을 수정하지 못했습니다.");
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
      const res = await apiFetch(`/api/v1/community/posts/${post.id}`, {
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
      const res = await apiFetch(`/api/v1/community/posts/${post.id}/comments`, {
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
      const res = await apiFetch(
        `/api/v1/community/posts/${post.id}/comments/${commentId}`,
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

  return (
    <div className="max-w-[1000px] space-y-6 text-ink">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/community" className={backLink}><LayoutIcon name="arrow_back" /> 커뮤니티 목록으로</Link>
        {post?.mine && !isEditing && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondaryButton} onClick={() => {
              setStockTags(post.stockTags ?? []);
              setEditTitle(post.title);
              setEditContent(post.content);
              setCategory(Object.hasOwn(postCategories, post.category) ? post.category : "GENERAL");
              setScope(post.portfolioSnapshot?.scope ?? "HOLDINGS");
              setIsEditing(true);
            }}>
              <LayoutIcon name="edit" /> 수정
            </button>
            <button type="button" className={`${secondaryButton} hover:!text-danger`} onClick={handleDeletePost}>
              <LayoutIcon name="delete" /> 삭제
            </button>
          </div>
        )}
      </div>

      {message && <p role="status" className="rounded-[9px] bg-success-tint px-4 py-3 text-sm text-[#0F7A58]">{message}</p>}
      {error && <p role="alert" className={errorBanner}>{error}</p>}

      {loading ? <p className="text-sm text-ink-secondary" role="status">게시글을 불러오는 중...</p> : !post ? (
        <div className={`${panel} p-6 text-sm text-ink-secondary`}>
          게시글을 표시할 수 없습니다.
          <button type="button" onClick={loadPost} className="ml-2 font-medium text-primary underline">다시 시도</button>
        </div>
      ) : (
        <>
          <article className={`${panel} space-y-6 p-5 sm:p-8`}>
            {isEditing ? (
              <form onSubmit={(event) => { event.preventDefault(); void handleUpdatePost(); }} className="space-y-4">
                <h1 className="text-xl font-bold">게시글 수정</h1>
                <label className="flex flex-col gap-2 text-sm font-semibold">
                  제목
                  <input required maxLength={120} className={`${field} font-normal`} value={editTitle} onChange={(event) => setEditTitle(event.target.value)} />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold">
                  본문
                  <textarea required rows={8} className={`${field} font-normal`} value={editContent} onChange={(event) => setEditContent(event.target.value)} />
                </label>
                <PostCategoryFields category={category} scope={scope}
                  onCategoryChange={setCategory} onScopeChange={setScope} />
                <RelatedStockTagsField tags={stockTags} onChange={setStockTags} />
                <div className="flex gap-2">
                  <button type="submit" className={primaryButton}>저장</button>
                  <button type="button" className={secondaryButton} onClick={() => {
                    setEditTitle(post.title);
                    setEditContent(post.content);
                    setIsEditing(false);
                  }}>취소</button>
                </div>
              </form>
            ) : (
              <>
                <header className="space-y-4 border-b border-border pb-5">
                  <p className="flex flex-wrap gap-3 text-xs tabular-nums text-ink-secondary sm:justify-end">
                    <span>{postCategories[post.category] ?? postCategories.GENERAL}</span>
                    <span>조회 {post.viewCount ?? 0}</span>
                    {post.createdAt && <time dateTime={post.createdAt}>{formatCommunityDate(post.createdAt)}</time>}
                  </p>
                  <h1 className="break-words text-[28px] font-bold leading-9 tracking-tight">{post.title}</h1>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary-tint text-xs font-semibold text-primary">
                        {post.authorNickname?.slice(0, 1) || "익"}
                      </span>
                      <span className="break-words text-sm font-semibold">
                        {post.authorNickname || "익명"}{post.mine && " (나)"}
                      </span>
                    </div>
                    <button type="button" aria-pressed={Boolean(post.likedByMe)} onClick={handleToggleLike}
                      className={`inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:bg-primary-tint ${post.likedByMe ? "bg-primary-tint text-primary" : "text-ink-secondary"}`}>
                      <LayoutIcon name="thumb_up" /> 추천 {post.likeCount ?? 0}
                    </button>
                  </div>
                  {Boolean(post.stockTags?.length) && (
                    <ul aria-label="관련 종목" className="flex flex-wrap gap-2">
                      {post.stockTags?.map((tag) => (
                        <li key={tag.stockId}>
                          <Link href={`/stocks/${tag.stockId}`} className="inline-flex rounded-full border border-border bg-primary-tint px-3 py-1 text-xs font-medium text-primary hover:underline">
                            {tag.name} {tag.ticker}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </header>
                <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{post.content}</p>
                {post.portfolioSnapshot && <PortfolioSnapshotCard snapshot={post.portfolioSnapshot} />}
              </>
            )}
          </article>

          <section aria-labelledby="community-comments" className={`${panel} p-5 sm:p-6`}>
            <h2 id="community-comments" className="font-semibold">댓글 <span className="tabular-nums text-primary">{comments.length}</span></h2>
            {comments.length === 0 ? <p className="py-5 text-sm text-ink-secondary">등록된 댓글이 없습니다.</p> : (
              <ul className="mt-3 divide-y divide-border">
                {comments.map((comment) => (
                  <li key={comment.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                    <div className="min-w-0 flex-1 basis-full space-y-1 sm:basis-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-semibold">{comment.authorNickname || "익명"}{comment.mine && " (나)"}</span>
                        {comment.createdAt && <time className="text-xs text-ink-secondary" dateTime={comment.createdAt}>{formatCommunityDate(comment.createdAt)}</time>}
                      </div>
                      <p className="whitespace-pre-wrap break-words text-sm">{comment.content}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" aria-pressed={Boolean(comment.liked)} onClick={() => handleToggleCommentLike(comment.id)}
                        className={`${secondaryButton} ${comment.liked ? "bg-primary-tint !text-primary" : ""}`}>
                        추천 {comment.likeCount ?? 0}
                      </button>
                      {comment.mine && (
                        <button type="button" onClick={() => handleDeleteComment(comment.id)} className={`${secondaryButton} hover:!text-danger`}>삭제</button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={handleAddComment} className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-start">
              <textarea aria-label="댓글 내용" rows={2} maxLength={500} value={commentText}
                onChange={(event) => setCommentText(event.target.value)} placeholder="댓글을 입력하세요"
                className={field} />
              <button type="submit" disabled={submittingComment || !commentText.trim()} className={`${primaryButton} shrink-0`}>
                {submittingComment ? "등록 중..." : "댓글 등록"}
              </button>
            </form>
          </section>
        </>
      )}
    </div>
  );
}
