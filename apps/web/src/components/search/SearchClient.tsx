'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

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

type CharacterItem = {
  id: string;
  slug: string;
  name: string;
  nameNative: string | null;
  imageUrl: string | null;
  media: {
    id: string;
    type: 'ANIME' | 'MANGA';
    slug: string;
    titleRomaji: string;
    titleEnglish: string | null;
    coverImageUrl: string | null;
  };
};

export function SearchClient({ apiBaseUrl }: { apiBaseUrl: string }) {
  const [mode, setMode] = useState<'MEDIA' | 'CHARACTERS'>('MEDIA');
  const [q, setQ] = useState('');
  const [mediaType, setMediaType] = useState<'ALL' | 'ANIME' | 'MANGA'>('ALL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [characterItems, setCharacterItems] = useState<CharacterItem[]>([]);
  const debounceRef = useRef<number | null>(null);

  const mediaUrl = useMemo(() => `${apiBaseUrl}/api/media/search`, [apiBaseUrl]);
  const charactersUrl = useMemo(() => `${apiBaseUrl}/api/characters/search`, [apiBaseUrl]);

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    const query = q.trim();
    if (!query) {
      setItems([]);
      setCharacterItems([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    debounceRef.current = window.setTimeout(async () => {
      try {
        if (mode === 'MEDIA') {
          const typeQs = mediaType !== 'ALL' ? `&type=${encodeURIComponent(mediaType)}` : '';
          const jsonRes = await fetch(
            `${mediaUrl}?q=${encodeURIComponent(query)}&limit=20${typeQs}`,
            { cache: 'no-store' },
          );
          if (!jsonRes.ok) throw new Error(`HTTP ${jsonRes.status}`);
          const json = (await jsonRes.json()) as { items: MediaItem[] };
          setItems(json.items ?? []);
          setCharacterItems([]);
        } else {
          const mt = mediaType !== 'ALL' ? `&mediaType=${encodeURIComponent(mediaType)}` : '';
          const jsonRes = await fetch(
            `${charactersUrl}?q=${encodeURIComponent(query)}&limit=20${mt}`,
            { cache: 'no-store' },
          );
          if (!jsonRes.ok) throw new Error(`HTTP ${jsonRes.status}`);
          const json = (await jsonRes.json()) as { items: CharacterItem[] };
          setCharacterItems(json.items ?? []);
          setItems([]);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Search failed');
        setItems([]);
        setCharacterItems([]);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [q, mediaType, mediaUrl, charactersUrl, mode]);

  const hasNoResults =
    q.trim() &&
    !loading &&
    !error &&
    (mode === 'MEDIA' ? items.length === 0 : characterItems.length === 0);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-xl font-semibold">Search</h1>
        <p className="mt-2 text-sm text-white/70">
          Searches the local catalog (seeded + imported). To import from AniList, use{' '}
          <a href="/import/media" className="underline">
            /import/media
          </a>
          .
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-white/60">Mode</span>
          <button
            onClick={() => setMode('MEDIA')}
            className={`rounded-lg px-3 py-2 font-semibold hover:bg-white/15 ${
              mode === 'MEDIA' ? 'bg-white/15' : 'bg-white/10'
            }`}
          >
            Titles
          </button>
          <button
            onClick={() => setMode('CHARACTERS')}
            className={`rounded-lg px-3 py-2 font-semibold hover:bg-white/15 ${
              mode === 'CHARACTERS' ? 'bg-white/15' : 'bg-white/10'
            }`}
          >
            Characters
          </button>
          <span className="mx-1 text-white/25">|</span>
          <span className="text-white/60">Type</span>
          <button
            onClick={() => setMediaType('ALL')}
            className={`rounded-lg px-3 py-2 font-semibold hover:bg-white/15 ${
              mediaType === 'ALL' ? 'bg-white/15' : 'bg-white/10'
            }`}
          >
            All
          </button>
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

        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="mt-3 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm outline-none placeholder:text-white/30"
          placeholder="e.g. steins;gate"
          autoFocus
        />

        {loading ? <div className="mt-3 text-sm text-white/60">Searching...</div> : null}
        {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}
        {!q.trim() ? (
          <div className="mt-3 text-sm text-white/60">
            Try <span className="font-mono">aot</span>, <span className="font-mono">steins</span>,
            or <span className="font-mono">death note</span>.
          </div>
        ) : null}
        {hasNoResults ? (
          <div className="mt-3 text-sm text-white/60">No results in the local catalog.</div>
        ) : null}
      </div>

      <div className="space-y-3">
        {mode === 'MEDIA'
          ? items.map((a) => (
              <a
                key={a.id}
                href={`/${a.type === 'MANGA' ? 'manga' : 'anime'}/${a.id}`}
                className="block rounded-xl border border-white/10 bg-white/5 p-5 hover:bg-white/7"
              >
                <div className="text-base font-semibold">{a.titleEnglish ?? a.titleRomaji}</div>
                <div className="mt-1 text-sm text-white/60">
                  {a.type === 'MANGA' ? 'Manga' : 'Anime'} · {a.titleRomaji}
                </div>
                {a.seasonLabel ? (
                  <div className="mt-2 text-xs text-white/50">{a.seasonLabel}</div>
                ) : null}
                {a.community ? (
                  <div className="mt-2 text-xs text-white/50">
                    {a.community.postCount ?? 0} posts / {a.community.listEntryCount ?? 0} list
                    entries
                  </div>
                ) : null}
                {typeof a.averageScore === 'number' ? (
                  <div className="mt-2 text-xs text-white/50">Score {a.averageScore}</div>
                ) : null}
              </a>
            ))
          : characterItems.map((c) => (
              <a
                key={c.id}
                href={`/characters/${c.id}`}
                className="block rounded-xl border border-white/10 bg-white/5 p-5 hover:bg-white/7"
              >
                <div className="text-base font-semibold">{c.name}</div>
                <div className="mt-1 text-sm text-white/60">
                  Character · {c.media.titleEnglish ?? c.media.titleRomaji}
                </div>
                <div className="mt-2 text-xs text-white/50">
                  {c.media.type === 'MANGA' ? 'Manga' : 'Anime'} · {c.media.titleRomaji}
                </div>
              </a>
            ))}
      </div>
    </div>
  );
}
