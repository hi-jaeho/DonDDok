import { apiFetch } from "@/shared/api/client";
import type {
  CommentCreatePayload,
  CommentItem,
  LikeToggleResponse,
  PostCreatePayload,
  PostDetail,
  PostSummary,
  PostUpdatePayload,
} from "./types";

export async function getPostsRequest(): Promise<PostSummary[]> {
  const response = await apiFetch("/api/community/posts", {
    method: "GET",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "게시글 목록을 불러오지 못했습니다.");
  }
  return Array.isArray(data) ? data : [];
}

export async function getPostDetailRequest(postId: number): Promise<PostDetail> {
  const response = await apiFetch(`/api/community/posts/${postId}`, {
    method: "GET",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "게시글 상세를 불러오지 못했습니다.");
  }
  return data;
}

export async function createPostRequest(
  payload: PostCreatePayload
): Promise<PostDetail> {
  const response = await apiFetch("/api/community/posts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "게시글 작성에 실패했습니다.");
  }
  return data;
}

export async function updatePostRequest(
  postId: number,
  payload: PostUpdatePayload
): Promise<PostDetail> {
  const response = await apiFetch(`/api/community/posts/${postId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "게시글 수정에 실패했습니다.");
  }
  return data;
}

export async function deletePostRequest(postId: number): Promise<string> {
  const response = await apiFetch(`/api/community/posts/${postId}`, {
    method: "DELETE",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "게시글 삭제에 실패했습니다.");
  }
  return data?.message ?? "게시글이 삭제되었습니다.";
}

export async function togglePostLikeRequest(
  postId: number
): Promise<LikeToggleResponse> {
  const response = await apiFetch(`/api/community/posts/${postId}/like`, {
    method: "POST",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "좋아요 처리에 실패했습니다.");
  }
  return data;
}

export async function createCommentRequest(
  postId: number,
  payload: CommentCreatePayload
): Promise<CommentItem> {
  const response = await apiFetch(`/api/community/posts/${postId}/comments`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "댓글 작성에 실패했습니다.");
  }
  return data;
}

export async function deleteCommentRequest(
  postId: number,
  commentId: number
): Promise<string> {
  const response = await apiFetch(
    `/api/community/posts/${postId}/comments/${commentId}`,
    {
      method: "DELETE",
    }
  );
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "댓글 삭제에 실패했습니다.");
  }
  return data?.message ?? "댓글이 삭제되었습니다.";
}