import { apiRequest } from "@/lib/apiClient";

export interface CommentDto {
  id: number;
  authorName?: string;
  content: string;
  createdAt: string;
  likeCount: number;
  likedByMe: boolean;
  isMine: boolean;
}

export interface PostDetailDto {
  id: number;
  title: string;
  content: string;
  authorName?: string;
  createdAt: string;
  viewCount: number;
  likeCount: number;
  likedByMe: boolean;
  isMine: boolean;
  comments: CommentDto[];
}

export const communityApi = {
  getPost: (postId: number | string) =>
    apiRequest<PostDetailDto>(`/api/community/posts/${postId}`),
  updatePost: (postId: number | string, payload: { title: string; content: string }) =>
    apiRequest<PostDetailDto>(`/api/community/posts/${postId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deletePost: (postId: number | string) =>
    apiRequest<void>(`/api/community/posts/${postId}`, { method: "DELETE" }),
  togglePostLike: (postId: number | string) =>
    apiRequest<{ likeCount: number; likedByMe: boolean }>(`/api/community/posts/${postId}/like`, {
      method: "POST",
    }),
  createComment: (postId: number | string, content: string) =>
    apiRequest<CommentDto>(`/api/community/posts/${postId}/comments`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
  deleteComment: (postId: number | string, commentId: number) =>
    apiRequest<void>(`/api/community/posts/${postId}/comments/${commentId}`, {
      method: "DELETE",
    }),
  toggleCommentLike: (postId: number | string, commentId: number) =>
    apiRequest<{ likeCount: number; likedByMe: boolean }>(
      `/api/community/posts/${postId}/comments/${commentId}/like`,
      { method: "POST" }
    ),
};