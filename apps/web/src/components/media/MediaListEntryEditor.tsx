'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref } from '@/lib/auth';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

type MediaType = 'ANIME' | 'MANGA';
type MediaListStatus = 'IN_PROGRESS' | 'COMPLETED' | 'DROPPED' | 'PLANNED';

type ListEntry = {
  id: string;
  status: MediaListStatus;
  progress: number | null;
  score: number | null;
  notes: string | null;
  startedAt: string | null;
  completedAt: string | null;
};

export function MediaListEntryEditor({
  mediaId,
  mediaType,
}: {
  mediaId: string;
  mediaType: MediaType;
}) {
  const { accessToken, authFetch } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPath = (() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  })();
  const path = useMemo(() => `/api/media/${mediaId}/list-entry`, [mediaId]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entry, setEntry] = useState<ListEntry | null>(null);

  const [status, setStatus] = useState<MediaListStatus>('IN_PROGRESS');
  const [progress, setProgress] = useState<string>('');
  const [score, setScore] = useState<string>('');

  async function load() {
    if (!accessToken) {
      setEntry(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(path, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { item: ListEntry | null };
      setEntry(json.item);
      if (json.item) {
        setStatus(json.item.status);
        setProgress(json.item.progress == null ? '' : String(json.item.progress));
        setScore(json.item.score == null ? '' : String(json.item.score));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
      setEntry(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, accessToken]);

  async function save() {
    if (!accessToken) {
      window.location.href = buildLoginHref(currentPath);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const body: { status: MediaListStatus; progress?: number; score?: number } = { status };
      if (progress.trim() !== '') body.progress = Number(progress);
      if (score.trim() !== '') body.score = Number(score);
      const method = entry ? 'PATCH' : 'POST';
      const res = await authFetch(path, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!accessToken) {
      window.location.href = buildLoginHref(currentPath);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch(path, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setEntry(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to remove');
    } finally {
      setSaving(false);
    }
  }

  const inProgressLabel = mediaType === 'MANGA' ? 'Reading' : 'Watching';
  const plannedLabel = mediaType === 'MANGA' ? 'Plan to read' : 'Plan to watch';
  const progressHint = mediaType === 'MANGA' ? 'e.g. 34 (chapters)' : 'e.g. 6 (episodes)';

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Your list</div>
        <div className="text-xs text-white/50">{entry ? 'In list' : 'Not in list'}</div>
      </div>

      {!accessToken ? (
        <div className="mt-3 text-sm text-white/60">
          <a href={buildLoginHref(currentPath)} className="underline">
            Log in
          </a>{' '}
          to track this {mediaType === 'MANGA' ? 'manga' : 'anime'}.
        </div>
      ) : (
        <>
          {loading ? <div className="mt-3 text-sm text-white/60">Loading...</div> : null}
          {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="text-xs text-white/60">
              Status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MediaListStatus)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white outline-none"
              >
                <option value="IN_PROGRESS">{inProgressLabel}</option>
                <option value="PLANNED">{plannedLabel}</option>
                <option value="COMPLETED">Completed</option>
                <option value="DROPPED">Dropped</option>
              </select>
            </label>

            <label className="text-xs text-white/60">
              Progress
              <input
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
                inputMode="numeric"
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white outline-none"
                placeholder={progressHint}
              />
            </label>

            <label className="text-xs text-white/60">
              Score
              <input
                value={score}
                onChange={(e) => setScore(e.target.value)}
                inputMode="numeric"
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white outline-none"
                placeholder="0-100"
              />
            </label>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <button
              onClick={() => void save()}
              disabled={saving}
              className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
            {entry ? (
              <button
                onClick={() => void remove()}
                disabled={saving}
                className="rounded-lg bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-100 hover:bg-red-500/20 disabled:opacity-60"
              >
                Remove
              </button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
