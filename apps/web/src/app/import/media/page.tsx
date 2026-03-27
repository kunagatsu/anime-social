'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { getApiBaseUrl } from '@/lib/api/client';
import { buildLoginHref } from '@/lib/auth';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

type MediaType = 'ANIME' | 'MANGA';

type ImportCandidate = {
  externalId: number;
  type: MediaType;
  title: string;
  titleEnglish: string | null;
  titleNative: string | null;
  coverImageUrl: string | null;
  season: string | null;
  seasonYear: number | null;
  episodes: number | null;
  chapters: number | null;
  volumes: number | null;
  status: string | null;
  averageScore: number | null;
  local: { id: string; slug: string } | null;
};

export default function ImportMediaPage() {
  const apiBaseUrl = getApiBaseUrl();
  const { accessToken, authFetch } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPath = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  const [type, setType] = useState<MediaType>('ANIME');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ id: string; type: MediaType; title: string } | null>(
    null,
  );
  const [items, setItems] = useState<ImportCandidate[]>([]);

  async function search() {
    const query = q.trim();
    if (!query) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(
        `${apiBaseUrl}/api/import/media/search?type=${encodeURIComponent(type)}&q=${encodeURIComponent(query)}&limit=12`,
        { cache: 'no-store' },
      );
      if (!res.ok) throw new Error(`Search failed: ${res.status}`);
      const json = (await res.json()) as { items?: ImportCandidate[] };
      setItems(json.items ?? []);
    } catch (e) {
      setItems([]);
      setError(e instanceof Error ? e.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  async function importOne(externalId: number) {
    if (!accessToken) return;
    setImportingId(externalId);
    setError(null);
    setSuccess(null);
    try {
      const res = await authFetch(`/api/import/media`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type, externalId }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Import failed: ${res.status}`);
      }
      const json = (await res.json()) as {
        outcome?: 'created' | 'linked_to_existing' | 'already_imported';
        item?: { id: string; type: MediaType; titleEnglish?: string | null; titleRomaji?: string };
      };
      const id = json.item?.id ?? '';
      const itemType = json.item?.type ?? type;
      const title = (json.item?.titleEnglish ?? json.item?.titleRomaji ?? 'Imported').trim();
      if (id) {
        const prefix =
          json.outcome === 'already_imported'
            ? 'Already imported'
            : json.outcome === 'linked_to_existing'
              ? 'Matched existing local media'
              : 'Imported';
        setSuccess({ id, type: itemType, title: `${prefix}: ${title}` });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed');
    } finally {
      setImportingId(null);
    }
  }

  const openHref = success ? `/${success.type === 'MANGA' ? 'manga' : 'anime'}/${success.id}` : '#';

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="text-lg font-semibold">Import media (dev tool)</div>
        <div className="mt-2 text-sm text-white/60">
          Searches AniList via the API and imports a selected anime or manga into the local
          database.
        </div>

        {!accessToken ? (
          <div className="mt-3 text-sm text-white/70">
            <Link href={buildLoginHref(currentPath)} className="underline">
              Log in
            </Link>{' '}
            to import.
          </div>
        ) : null}

        {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}
        {success ? (
          <div className="mt-3 text-sm text-emerald-200">
            {success.title}.{' '}
            <Link href={openHref} className="underline">
              Open
            </Link>
          </div>
        ) : null}

        <div className="mt-4 flex items-center gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as MediaType)}
            className="rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white outline-none"
          >
            <option value="ANIME">Anime</option>
            <option value="MANGA">Manga</option>
          </select>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm outline-none placeholder:text-white/30"
            placeholder={
              type === 'MANGA' ? 'Search manga to import...' : 'Search anime to import...'
            }
          />
          <button
            onClick={() => void search()}
            disabled={loading}
            className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {items.map((x) => (
          <div key={x.externalId} className="rounded-xl border border-white/10 bg-black/20 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">{x.title}</div>
                <div className="mt-1 text-xs text-white/60">
                  {[
                    x.type === 'ANIME'
                      ? [
                          x.seasonYear ? String(x.seasonYear) : null,
                          x.season,
                          x.episodes != null ? `${x.episodes} eps` : null,
                        ]
                          .filter(Boolean)
                          .join(' / ')
                      : [
                          x.chapters != null ? `${x.chapters} ch` : null,
                          x.volumes != null ? `${x.volumes} vol` : null,
                        ]
                          .filter(Boolean)
                          .join(' / '),
                    x.status,
                    x.averageScore != null ? `score ${x.averageScore}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
                {x.local ? (
                  <div className="mt-2 text-xs text-emerald-200">
                    Already imported.{' '}
                    <Link
                      href={`/${x.type === 'MANGA' ? 'manga' : 'anime'}/${x.local.id}`}
                      className="underline"
                    >
                      Open
                    </Link>
                  </div>
                ) : null}
              </div>
              <button
                onClick={() => void importOne(x.externalId)}
                disabled={!accessToken || importingId === x.externalId || Boolean(x.local)}
                className="rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/15 disabled:opacity-60"
              >
                {x.local ? 'Imported' : importingId === x.externalId ? 'Importing...' : 'Import'}
              </button>
            </div>
          </div>
        ))}
        {!loading && items.length === 0 ? (
          <div className="text-sm text-white/60">Search to preview import candidates.</div>
        ) : null}
      </div>
    </div>
  );
}
