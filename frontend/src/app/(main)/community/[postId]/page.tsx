import PostDetailPage from "@/features/community/components/PostDetailPage";

export default async function CommunityPostDetailRoute({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = await params;
  return <PostDetailPage postId={postId} />;
}