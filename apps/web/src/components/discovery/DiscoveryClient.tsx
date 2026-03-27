'use client';

import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';

type MediaItem = {
  id: string;
  type: 'ANIME' | 'MANGA';
  slug: string;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImageUrl: string | null;
  averageScore: number | null;
  seasonLabel?: string | null;
  community?: { postCount?: number; listEntryCount?: number } | null;
};

export function DiscoveryClient({ apiBaseUrl }: { apiBaseUrl: string }) {
  const [mediaType, setMediaType] = useState<'ANIME' | 'MANGA'>('ANIME');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trending, setTrending] = useState<MediaItem[]>([]);
  const [popular, setPopular] = useState<MediaItem[]>([]);
  const [recentlyAdded, setRecentlyAdded] = useState<MediaItem[]>([]);
  const [currentSeason, setCurrentSeason] = useState<{
    season: string;
    year: number;
    items: MediaItem[];
  } | null>(null);

  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<MediaItem[]>([]);

  const trendingUrl = useMemo(
    () => `${apiBaseUrl}/api/media/trending?limit=6&type=${encodeURIComponent(mediaType)}`,
    [apiBaseUrl, mediaType],
  );
  const popularUrl = useMemo(
    () => `${apiBaseUrl}/api/media/popular?limit=6&type=${encodeURIComponent(mediaType)}`,
    [apiBaseUrl, mediaType],
  );
  const recentlyUrl = useMemo(
    () => `${apiBaseUrl}/api/media/recently-added?limit=6&type=${encodeURIComponent(mediaType)}`,
    [apiBaseUrl, mediaType],
  );
  const seasonUrl = useMemo(() => `${apiBaseUrl}/api/media/seasons/current?limit=6`, [apiBaseUrl]);

  useEffect(() => {
    let canceled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [t, p, r, s] = await Promise.all([
          fetch(trendingUrl, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)),
          fetch(popularUrl, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)),
          fetch(recentlyUrl, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)),
          mediaType === 'ANIME'
            ? fetch(seasonUrl, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null))
            : Promise.resolve(null),
        ]);
        if (canceled) return;
        setTrending((t?.items as MediaItem[] | undefined) ?? []);
        setPopular((p?.items as MediaItem[] | undefined) ?? []);
        setRecentlyAdded((r?.items as MediaItem[] | undefined) ?? []);
        setCurrentSeason(
          s
            ? ({
                season: s.season as string,
                year: s.year as number,
                items: (s.items as MediaItem[]) ?? [],
              } as any)
            : null,
        );
      } catch (e) {
        if (canceled) return;
        setError(e instanceof Error ? e.message : 'Failed to load discovery');
        setTrending([]);
        setPopular([]);
        setRecentlyAdded([]);
        setCurrentSeason(null);
      } finally {
        if (!canceled) setLoading(false);
      }
    }
    void load();
    return () => {
      canceled = true;
    };
  }, [mediaType, popularUrl, recentlyUrl, seasonUrl, trendingUrl]);

  async function search() {
    const query = q.trim();
    if (!query) return;
    setSearching(true);
    setError(null);
    try {
      const res = await fetch(
        `${apiBaseUrl}/api/media/search?type=${encodeURIComponent(mediaType)}&q=${encodeURIComponent(
          query,
        )}&limit=8`,
        {
          cache: 'no-store',
        },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { items: MediaItem[] };
      setResults(json.items ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Search failed');
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold">Discover</div>
        {loading ? <div className="text-xs text-white/50">Loading...</div> : null}
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs">
        <button
          onClick={() => setMediaType('ANIME')}
          className={`rounded-lg px-3 py-2 font-semibold hover:bg-white/15 ${
            mediaType === 'ANIME' ? 'bg-white/15' : 'bg-white/10'
          }`}
        >
          Anime
        </button>
        <button
          onClick={() => setMediaType('MANGA')}
          className={`rounded-lg px-3 py-2 font-semibold hover:bg-white/15 ${
            mediaType === 'MANGA' ? 'bg-white/15' : 'bg-white/10'
          }`}
        >
          Manga
        </button>
      </div>

      {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}

      <div className="mt-4">
        <div className="text-xs font-semibold text-white/70">Search (local catalog)</div>
        <div className="mt-2 flex items-center gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void search();
            }}
            className="w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm outline-none placeholder:text-white/30"
            placeholder="Search by title or slug..."
          />
          <button
            onClick={() => void search()}
            disabled={searching}
            className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
          >
            {searching ? '...' : 'Go'}
          </button>
        </div>

        {results.length ? (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {results.map((a) => (
              <a
                key={a.id}
                href={`/${a.type === 'MANGA' ? 'manga' : 'anime'}/${a.id}`}
                className="rounded-lg border border-white/10 bg-black/20 p-3 hover:bg-black/25"
              >
                <div className="text-sm font-semibold">{a.titleEnglish ?? a.titleRomaji}</div>
                <div className="text-xs text-white/60">{a.seasonLabel ?? a.titleRomaji}</div>
              </a>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Section
          title="Trending"
          empty={!loading && trending.length === 0 ? 'No items yet.' : null}
        >
          {trending.map((a) => (
            <MediaLink key={a.id} media={a} subtitle={a.seasonLabel ?? a.titleRomaji} />
          ))}
        </Section>

        <Section
          title="Popular"
          empty={!loading && popular.length === 0 ? 'No local popularity yet.' : null}
        >
          {popular.map((a) => (
            <MediaLink
              key={a.id}
              media={a}
              subtitle={
                (a.community?.postCount ?? 0) > 0 || (a.community?.listEntryCount ?? 0) > 0
                  ? `${a.community?.postCount ?? 0} posts / ${a.community?.listEntryCount ?? 0} list entries`
                  : (a.seasonLabel ?? a.titleRomaji)
              }
            />
          ))}
        </Section>

        <Section
          title="Recently added"
          empty={!loading && recentlyAdded.length === 0 ? 'No items yet.' : null}
        >
          {recentlyAdded.map((a) => (
            <MediaLink key={a.id} media={a} subtitle={a.seasonLabel ?? a.titleRomaji} />
          ))}
        </Section>

        {mediaType === 'ANIME' ? (
          <Section
            title={
              currentSeason
                ? `Current season (${currentSeason.season} ${currentSeason.year})`
                : 'Current season'
            }
            empty={
              !loading && (currentSeason?.items?.length ?? 0) === 0
                ? 'No season-tagged anime yet (dev fallback).'
                : null
            }
          >
            {(currentSeason?.items ?? []).map((a) => (
              <MediaLink key={a.id} media={a} subtitle={a.seasonLabel ?? a.titleRomaji} />
            ))}
          </Section>
        ) : null}
      </div>
    </div>
  );
}

function MediaLink({ media, subtitle }: { media: MediaItem; subtitle: string }) {
  return (
    <a
      href={`/${media.type === 'MANGA' ? 'manga' : 'anime'}/${media.id}`}
      className="block rounded-lg border border-white/10 bg-black/20 p-3 hover:bg-black/25"
    >
      <div className="text-sm font-semibold">{media.titleEnglish ?? media.titleRomaji}</div>
      <div className="text-xs text-white/60">{subtitle}</div>
    </a>
  );
}

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string | null;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="text-xs font-semibold text-white/70">{title}</div>
      <div className="mt-2 space-y-2">{children}</div>
      {empty ? <div className="mt-2 text-sm text-white/60">{empty}</div> : null}
    </div>
  );
}
