'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { ListEditorClient } from '@/components/lists/ListEditorClient';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

type ListDetail = {
  item: {
    id: string;
    userId: string;
    name: string;
    description: string | null;
    isPublic: boolean;
    itemCount: number;
    createdAt: string;
    updatedAt: string;
  };
  owner: { id: string; username: string; displayName: string | null; avatarUrl: string | null };
  items: Array<{
    id: string;
    mediaId: string;
    note: string | null;
    position: number;
    createdAt: string;
    media: {
      id: string;
      type: 'ANIME' | 'MANGA';
      slug: string;
      titleRomaji: string;
      titleEnglish: string | null;
      coverImageUrl: string | null;
    };
  }>;
};

export default function ListPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? '';
  const { apiBaseUrl, authFetch } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ListDetail | null>(null);

  useEffect(() => {
    let canceled = false;
    async function load() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const res = await authFetch(`/api/custom-lists/${id}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as ListDetail;
        if (!canceled) setData(json);
      } catch (e) {
        if (!canceled) {
          setError(e instanceof Error ? e.message : 'Failed to load list');
          setData(null);
        }
      } finally {
        if (!canceled) setLoading(false);
      }
    }
    void load();
    return () => {
      canceled = true;
    };
  }, [authFetch, id]);

  if (loading) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-white/60">
        Loading...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-xl font-semibold">List</h1>
        <p className="mt-2 text-white/70">List not found.</p>
        {error ? <p className="mt-2 text-xs text-white/50">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">{data.item.name}</h1>
          <div className="text-xs text-white/50">{data.item.isPublic ? 'Public' : 'Private'}</div>
        </div>
        <div className="mt-2 text-sm text-white/70">
          By{' '}
          <a href={`/profile/${data.owner.id}`} className="hover:underline">
            @{data.owner.username}
          </a>
        </div>
        {data.item.description ? (
          <p className="mt-2 text-white/70">{data.item.description}</p>
        ) : null}
        <div className="mt-3 text-xs text-white/50">{data.item.itemCount} items</div>
      </div>

      <ListEditorClient
        apiBaseUrl={apiBaseUrl}
        listId={id}
        ownerUserId={data.item.userId}
        initialName={data.item.name}
        initialDescription={data.item.description}
        initialIsPublic={data.item.isPublic}
      />

      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="text-sm font-semibold">Entries</div>
        <div className="mt-4 space-y-3">
          {data.items.map((it) => (
            <a
              key={it.id}
              href={`/${it.media.type === 'MANGA' ? 'manga' : 'anime'}/${it.media.id}`}
              className="block rounded-lg border border-white/10 bg-black/20 p-4 hover:bg-black/25"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-semibold">
                  {it.media.titleEnglish ?? it.media.titleRomaji}
                </div>
                <div className="text-xs text-white/50">#{it.position}</div>
              </div>
              <div className="mt-1 text-xs text-white/60">
                {it.media.type === 'MANGA' ? 'Manga' : 'Anime'} · {it.media.titleRomaji}
              </div>
              {it.note ? <div className="mt-2 text-sm text-white/70">{it.note}</div> : null}
            </a>
          ))}
          {data.items.length === 0 ? (
            <div className="text-sm text-white/60">
              No items yet. Add a title from its detail page (Attach → “Add to custom list”).
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
