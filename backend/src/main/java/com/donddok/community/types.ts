export interface PostSummary {
  id: number;
  title: string;
  authorId: number;
  authorNickname: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CommentItem {
  id: number;
  authorId: number;
  authorNickname: string;
  content: string;
  mine: boolean;
  createdAt: string;
}

export interface PostDetail {
  id: number;
  title: string;
  content: string;
  authorId: number;
  authorNickname: string;
  viewCount: number;
  likeCount: number;
  likedByMe: boolean;
  mine: boolean;
  comments: CommentItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PostCreatePayload {
  title: string;
  content: string;
}

export interface PostUpdatePayload {
  title: string;
  content: string;
}

export interface CommentCreatePayload {
  content: string;
}

export interface LikeToggleResponse {
  liked: boolean;
  likeCount: number;
}