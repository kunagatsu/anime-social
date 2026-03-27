'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref } from '@/lib/auth';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

type CustomList = { id: string; name: string; isPublic: boolean };

export function AddToCustomList({ apiBaseUrl, mediaId }: { apiBaseUrl: string; mediaId: string }) {
  const { accessToken, user, authFetch } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPath = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [lists, setLists] = useState<CustomList[]>([]);
  const [listId, setListId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const listsPath = useMemo(
    () => (user?.id ? `/api/profile/${user.id}/custom-lists` : null),
    [user?.id],
  );

  useEffect(() => {
    let canceled = false;
    async function load() {
      setLoading(true);
      setError(null);
      setSuccess(null);
      try {
        if (!accessToken || !listsPath) {
          setLists([]);
          setListId('');
          return;
        }
        const res = await authFetch(listsPath, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { items?: any[] };
        if (canceled) return;
        const items = (json.items ?? []).map((x) => ({
          id: x.id as string,
          name: x.name as string,
          isPublic: Boolean(x.isPublic),
        }));
        setLists(items);
        setListId(items[0]?.id ?? '');
      } catch (e) {
        if (canceled) return;
        setError(e instanceof Error ? e.message : 'Failed to load lists');
        setLists([]);
        setListId('');
      } finally {
        if (!canceled) setLoading(false);
      }
    }
    void load();
    return () => {
      canceled = true;
    };
  }, [accessToken, authFetch, listsPath]);

  async function add() {
    if (!accessToken) {
      window.location.href = buildLoginHref(currentPath);
      return;
    }
    if (!listId) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await authFetch(`/api/custom-lists/${listId}/items`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mediaId, note: note.trim() || undefined }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }
      setNote('');
      const list = lists.find((l) => l.id === listId);
      setSuccess(list ? `Added to "${list.name}".` : 'Added.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Add to custom list</div>
        {loading ? <div className="text-xs text-white/50">Loading...</div> : null}
      </div>
      {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}
      {success ? <div className="mt-3 text-sm text-emerald-200">{success}</div> : null}

      {!accessToken ? (
        <div className="mt-3 text-sm text-white/60">
          <a href={buildLoginHref(currentPath)} className="underline">
            Log in
          </a>{' '}
          to manage custom lists.
        </div>
      ) : lists.length === 0 ? (
        <div className="mt-3 text-sm text-white/60">
          Create a custom list on your profile first.
        </div>
      ) : (
        <>
          <label className="mt-4 block text-xs text-white/60">
            List
            <select
              value={listId}
              onChange={(e) => setListId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white outline-none"
            >
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>

          <label className="mt-3 block text-xs text-white/60">
            Note (optional)
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full resize-none rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white outline-none placeholder:text-white/30"
              placeholder="Why this belongs here..."
              rows={2}
            />
          </label>

          <div className="mt-4 flex justify-end">
            <button
              onClick={() => void add()}
              disabled={saving}
              className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Add'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
