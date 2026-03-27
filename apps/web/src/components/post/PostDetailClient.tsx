'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref } from '@/lib/auth';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

type PostDetail = {
  id: string;
  content: string;
  imageUrl: string | null;
  category: 'DISCUSSION' | 'FANART' | 'COSPLAY' | 'MEME' | 'EDIT' | 'GENERAL';
  createdAt: string;
  likedByMe: boolean;
  likeCount: number;
  commentCount: number;
  author: { id: string; username: string; displayName: string | null; avatarUrl: string | null };
  media: {
    id: string;
    type: 'ANIME' | 'MANGA';
    slug: string;
    titleRomaji: string;
    titleEnglish: string | null;
    coverImageUrl: string | null;
  };
  character: { id: string; slug: string; name: string; imageUrl: string | null } | null;
  comments: Array<{
    id: string;
    content: string;
    createdAt: string;
    author: { id: string; username: string; displayName: string | null; avatarUrl: string | null };
  }>;
};

export function PostDetailClient({ apiBaseUrl, postId }: { apiBaseUrl: string; postId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { accessToken, authFetch } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [post, setPost] = useState<PostDetail | null>(null);
  const [comment, setComment] = useState('');

  const path = useMemo(() => `/api/posts/${postId}`, [postId]);
  const currentPath = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(path, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Post failed: ${res.status}`);
      const json = (await res.json()) as { item: PostDetail };
      setPost(json.item);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load post');
      setPost(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, accessToken]);

  async function toggleLike() {
    if (!post) return;
    if (!accessToken) {
      router.push(buildLoginHref(currentPath));
      return;
    }
    try {
      const res = await authFetch(`/api/posts/${postId}/like`, {
        method: post.likedByMe ? 'DELETE' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(`Like failed: ${res.status}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to like');
    }
  }

  async function addComment() {
    if (!accessToken) {
      router.push(buildLoginHref(currentPath));
      return;
    }
    const content = comment.trim();
    if (!content) return;
    setComment('');
    try {
      const res = await authFetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error(`Comment failed: ${res.status}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to comment');
    }
  }

  if (loading) return <div className="text-sm text-white/60">Loading...</div>;
  if (error) return <div className="text-sm text-red-200">{error}</div>;
  if (!post) return <div className="text-sm text-white/60">Not found.</div>;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center justify-between gap-3">
          <a href={`/profile/${post.author.id}`} className="text-sm text-white/85 hover:underline">
            @{post.author.username}
          </a>
          <div className="text-xs text-white/50">{new Date(post.createdAt).toLocaleString()}</div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/60">
          <a
            href={`/${post.media.type === 'MANGA' ? 'manga' : 'anime'}/${post.media.id}`}
            className="hover:underline"
          >
            {post.media.type === 'MANGA' ? 'Manga' : 'Anime'}:{' '}
            {post.media.titleEnglish ?? post.media.titleRomaji}
          </a>
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5">
            {post.category}
          </span>
          {post.character ? (
            <a
              href={`/characters/${post.character.id}`}
              className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 hover:underline"
            >
              {post.character.name}
            </a>
          ) : null}
        </div>
        {post.imageUrl ? (
          <div className="mt-3">
            <img
              src={`${apiBaseUrl}${post.imageUrl}`}
              alt="Post image"
              className="w-full rounded-lg border border-white/10 object-cover"
              style={{ maxHeight: 720 }}
              loading="lazy"
            />
          </div>
        ) : null}
        {post.content ? (
          <div className="mt-3 whitespace-pre-wrap text-sm">{post.content}</div>
        ) : post.imageUrl ? (
          <div className="mt-3 text-sm text-white/60">Image post</div>
        ) : null}
        <div className="mt-4 flex items-center justify-between text-xs text-white/60">
          <div>
            {post.likeCount} likes / {post.commentCount} comments
          </div>
          <button
            onClick={() => void toggleLike()}
            className="rounded-md bg-white/10 px-2 py-1 hover:bg-white/15"
          >
            {post.likedByMe ? 'Unlike' : 'Like'}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="text-sm font-semibold">Add comment</div>
        {!accessToken ? (
          <div className="mt-3 text-sm text-white/60">
            <a href={buildLoginHref(currentPath)} className="underline">
              Log in
            </a>{' '}
            to comment.
          </div>
        ) : (
          <>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mt-3 w-full resize-none rounded-lg border border-white/10 bg-black/30 p-3 text-sm outline-none placeholder:text-white/30"
              placeholder="Write a comment..."
              rows={3}
            />
            <div className="mt-3 flex justify-end">
              <button
                onClick={() => void addComment()}
                className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15"
              >
                Comment
              </button>
            </div>
          </>
        )}
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="text-sm font-semibold">Comments</div>
        {post.comments.length === 0 ? (
          <div className="mt-3 text-sm text-white/60">No comments yet.</div>
        ) : (
          <div className="mt-3 space-y-2">
            {post.comments.map((c) => (
              <div key={c.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
                <a
                  href={`/profile/${c.author.id}`}
                  className="text-xs text-white/70 hover:underline"
                >
                  @{c.author.username}
                </a>
                <div className="mt-1 whitespace-pre-wrap text-sm">{c.content}</div>
                <div className="mt-2 text-xs text-white/50">
                  {new Date(c.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
