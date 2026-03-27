'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

type PostCategory = 'DISCUSSION' | 'FANART' | 'COSPLAY' | 'MEME' | 'EDIT' | 'GENERAL';

type PostItem = {
  id: string;
  content: string;
  imageUrl: string | null;
  category: PostCategory;
  createdAt: string;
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
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

export function MediaHubPostsClient({
  apiBaseUrl,
  mediaId,
  kindLabel,
}: {
  apiBaseUrl: string;
  mediaId: string;
  kindLabel: string;
}) {
  const { accessToken, authFetch } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<PostItem[]>([]);
  const [sort, setSort] = useState<'recent' | 'top'>('recent');
  const [category, setCategory] = useState<'ALL' | PostCategory>('ALL');

  const url = useMemo(() => {
    const qs = new URLSearchParams();
    qs.set('limit', '30');
    qs.set('sort', sort);
    if (category !== 'ALL') qs.set('category', category);
    return `/api/media/${mediaId}/posts?${qs.toString()}`;
  }, [category, mediaId, sort]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { items?: PostItem[] };
      setItems(json.items ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, accessToken]);

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-semibold">Community posts</div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as any)}
            className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-xs text-white outline-none"
          >
            <option value="recent">Recent</option>
            <option value="top">Top</option>
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-xs text-white outline-none"
          >
            <option value="ALL">All categories</option>
            <option value="GENERAL">General</option>
            <option value="DISCUSSION">Discussion</option>
            <option value="FANART">Fanart</option>
            <option value="COSPLAY">Cosplay</option>
            <option value="MEME">Meme</option>
            <option value="EDIT">Edit</option>
          </select>
          <button
            onClick={() => void load()}
            className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs hover:bg-white/10"
          >
            Refresh
          </button>
        </div>
      </div>

      {loading ? <div className="mt-4 text-sm text-white/60">Loading…</div> : null}
      {error ? <div className="mt-4 text-sm text-red-200">{error}</div> : null}

      <div className="mt-4 space-y-3">
        {items.map((p) => (
          <div key={p.id} className="rounded-lg border border-white/10 bg-black/20 p-4">
            <div className="flex items-center justify-between gap-3">
              <Link
                href={`/profile/${p.author.id}`}
                className="text-xs text-white/70 hover:underline"
              >
                @{p.author.username}
              </Link>
              <Link href={`/post/${p.id}`} className="text-xs text-white/50 hover:underline">
                {new Date(p.createdAt).toLocaleString()}
              </Link>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/65">
              <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5">
                {p.category}
              </span>
              {p.character ? (
                <Link
                  href={`/characters/${p.character.id}`}
                  className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 hover:underline"
                >
                  {p.character.name}
                </Link>
              ) : null}
            </div>

            <Link
              href={`/post/${p.id}`}
              className="mt-2 block whitespace-pre-wrap text-sm hover:underline"
            >
              {p.content ? p.content : p.imageUrl ? 'Image post' : ''}
            </Link>
            {p.imageUrl ? (
              <Link href={`/post/${p.id}`} className="mt-3 block">
                <img
                  src={`${apiBaseUrl}${p.imageUrl}`}
                  alt="Post image"
                  className="w-full rounded-lg border border-white/10 object-cover"
                  style={{ maxHeight: 520 }}
                  loading="lazy"
                />
              </Link>
            ) : null}
            <div className="mt-3 text-xs text-white/60">
              {p.likeCount} likes / {p.commentCount} comments
            </div>
          </div>
        ))}

        {!loading && !error && items.length === 0 ? (
          <div className="text-sm text-white/60">
            No posts for this {kindLabel.toLowerCase()} yet. Use the composer above to start the
            conversation.
          </div>
        ) : null}
      </div>
    </div>
  );
}
