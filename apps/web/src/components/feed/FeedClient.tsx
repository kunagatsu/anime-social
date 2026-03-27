'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { PostComposer } from '@/components/post/PostComposer';
import { buildLoginHref } from '@/lib/auth';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

type FeedItem = {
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
};

type FeedResponse = {
  viewerUserId: string | null;
  sort?: 'latest' | 'top';
  items: FeedItem[];
};

export function FeedClient({ apiBaseUrl }: { apiBaseUrl: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { accessToken, authFetch } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<FeedResponse | null>(null);
  const [sort, setSort] = useState<'latest' | 'top'>('latest');

  const feedPath = useMemo(() => `/api/feed?limit=30&sort=${encodeURIComponent(sort)}`, [sort]);
  const currentPath = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(feedPath, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Feed failed: ${res.status}`);
      const json = (await res.json()) as FeedResponse;
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load feed');
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedPath, accessToken]);

  async function toggleLike(item: FeedItem) {
    if (!accessToken) {
      router.push(buildLoginHref(currentPath));
      return;
    }
    try {
      const res = await authFetch(`/api/posts/${item.id}/like`, {
        method: item.likedByMe ? 'DELETE' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(`Like failed: ${res.status}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to like');
    }
  }

  return (
    <div className="space-y-4">
      <PostComposer apiBaseUrl={apiBaseUrl} onPosted={() => void load()} />

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold">Home feed</div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSort('latest')}
              className={`rounded-lg px-2 py-1 text-xs hover:bg-white/15 ${
                sort === 'latest' ? 'bg-white/15' : 'bg-white/10'
              }`}
            >
              Latest
            </button>
            <button
              onClick={() => setSort('top')}
              className={`rounded-lg px-2 py-1 text-xs hover:bg-white/15 ${
                sort === 'top' ? 'bg-white/15' : 'bg-white/10'
              }`}
            >
              Top
            </button>
            <button
              onClick={() => void load()}
              className="rounded-lg bg-white/10 px-2 py-1 text-xs hover:bg-white/15"
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? <div className="mt-3 text-sm text-white/60">Loading...</div> : null}
        {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}

        {!loading && !error && (data?.items?.length ?? 0) === 0 ? (
          <div className="mt-3 text-sm text-white/60">
            No posts yet. Seed demo content with{' '}
            <span className="font-mono">POST {apiBaseUrl}/api/dev/seed</span> and refresh.
          </div>
        ) : null}

        <div className="mt-4 space-y-3">
          {data?.items?.map((item) => (
            <div key={item.id} className="rounded-xl border border-white/10 bg-black/20 p-5">
              <div className="flex items-center justify-between gap-3">
                <a
                  href={`/profile/${item.author.id}`}
                  className="text-sm font-semibold hover:underline"
                >
                  @{item.author.username}
                </a>
                <a href={`/post/${item.id}`} className="text-xs text-white/50 hover:underline">
                  {new Date(item.createdAt).toLocaleString()}
                </a>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/65">
                <a
                  href={`/${item.media.type === 'MANGA' ? 'manga' : 'anime'}/${item.media.id}`}
                  className="inline-flex items-center gap-2 hover:underline"
                >
                  <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5">
                    {item.media.type === 'MANGA' ? 'Manga' : 'Anime'}
                  </span>
                  <span>{item.media.titleEnglish ?? item.media.titleRomaji}</span>
                </a>
                <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5">
                  {item.category}
                </span>
                {item.character ? (
                  <a
                    href={`/characters/${item.character.id}`}
                    className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 hover:underline"
                  >
                    {item.character.name}
                  </a>
                ) : null}
              </div>

              <a href={`/post/${item.id}`} className="mt-3 block whitespace-pre-wrap text-sm">
                {item.content ? item.content : item.imageUrl ? 'Image post' : ''}
              </a>

              {item.imageUrl ? (
                <a href={`/post/${item.id}`} className="mt-3 block">
                  <img
                    src={`${apiBaseUrl}${item.imageUrl}`}
                    alt="Post image"
                    className="w-full rounded-lg border border-white/10 object-cover"
                    style={{ maxHeight: 520 }}
                    loading="lazy"
                  />
                </a>
              ) : null}

              <div className="mt-4 flex items-center justify-between gap-3 text-xs text-white/65">
                <div className="tabular-nums">
                  {item.likeCount} likes / {item.commentCount} comments
                </div>
                <button
                  onClick={() => void toggleLike(item)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold hover:bg-white/15 ${
                    item.likedByMe ? 'bg-white/15' : 'bg-white/10'
                  }`}
                >
                  {item.likedByMe ? 'Unlike' : 'Like'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
