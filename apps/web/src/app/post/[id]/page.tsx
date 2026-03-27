import { PostDetailClient } from '@/components/post/PostDetailClient';
import { getApiBaseUrl } from '@/lib/api/client';

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = getApiBaseUrl();

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-xl font-semibold">Post</h1>
        <p className="mt-2 text-white/70">Likes and comments require login.</p>
      </div>
      <PostDetailClient apiBaseUrl={base} postId={id} />
    </div>
  );
}
