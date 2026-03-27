'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref } from '@/lib/auth';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

type CustomList = {
  id: string;
  name: string;
  description: string | null;
  isPublic: boolean;
  itemCount: number;
  previewMedia: Array<{
    id: string;
    type: 'ANIME' | 'MANGA';
    titleRomaji: string;
    titleEnglish: string | null;
  }> | null;
};

export function ProfileCustomListsClient({ profileId }: { apiBaseUrl: string; profileId: string }) {
  const { accessToken, user, authFetch } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPath = (() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  })();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [lists, setLists] = useState<CustomList[]>([]);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);

  const listsPath = useMemo(() => `/api/profile/${profileId}/custom-lists`, [profileId]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(listsPath, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { items?: CustomList[] };
      setLists((json.items ?? []) as CustomList[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load lists');
      setLists([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listsPath, accessToken]);

  const canCreate = Boolean(accessToken) && user?.id === profileId;

  async function createList() {
    if (!accessToken) {
      window.location.href = buildLoginHref(currentPath);
      return;
    }
    const n = name.trim();
    if (!n) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await authFetch(`/api/custom-lists`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: n, description: description.trim() || undefined, isPublic }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }
      setName('');
      setDescription('');
      setIsPublic(true);
      setSuccess('Created.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Custom lists</div>
        {loading ? <div className="text-xs text-white/50">Loading...</div> : null}
      </div>

      {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}
      {success ? <div className="mt-3 text-sm text-emerald-200">{success}</div> : null}

      {!accessToken ? (
        <div className="mt-4 text-sm text-white/60">
          <a href={buildLoginHref(currentPath)} className="underline">
            Log in
          </a>{' '}
          to create and manage your custom lists.
        </div>
      ) : null}

      {canCreate ? (
        <div className="mt-4 rounded-lg border border-white/10 bg-black/20 p-4">
          <div className="text-xs font-semibold text-white/70">Create list</div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm outline-none placeholder:text-white/30"
            placeholder="List name..."
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-2 w-full resize-none rounded-lg border border-white/10 bg-black/30 p-2 text-sm outline-none placeholder:text-white/30"
            placeholder="Description (optional)..."
            rows={2}
          />
          <label className="mt-2 flex items-center justify-between gap-2 text-xs text-white/70">
            <span>Public</span>
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
          </label>
          <div className="mt-2 text-xs text-white/50">
            Public lists show up on profiles and can be opened by anyone.
          </div>
          <div className="mt-3 flex justify-end">
            <button
              onClick={() => void createList()}
              disabled={saving}
              className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Create'}
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-4 space-y-3">
        {lists.map((l) => (
          <a
            key={l.id}
            href={`/lists/${l.id}`}
            className="block rounded-lg border border-white/10 bg-black/20 p-4 hover:bg-black/25"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold">{l.name}</div>
              <div className="text-xs text-white/50">{l.isPublic ? 'Public' : 'Private'}</div>
            </div>
            {l.description ? (
              <div className="mt-1 text-sm text-white/70">{l.description}</div>
            ) : null}
            <div className="mt-2 text-xs text-white/60">{l.itemCount} items</div>
            {l.previewMedia?.length ? (
              <div className="mt-2 text-xs text-white/50">
                Preview: {l.previewMedia.map((a) => a.titleEnglish ?? a.titleRomaji).join(' / ')}
              </div>
            ) : null}
          </a>
        ))}
        {!loading && lists.length === 0 ? (
          <div className="text-sm text-white/60">
            No lists yet. Create one and start collecting peak, comfort, and hot-take picks.
          </div>
        ) : null}
      </div>
    </div>
  );
}
