'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref } from '@/lib/auth';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

type MediaItem = {
  id: string;
  type: 'ANIME' | 'MANGA';
  slug: string;
  titleRomaji: string;
  titleEnglish: string | null;
};

type CharacterItem = {
  id: string;
  slug: string;
  name: string;
  nameNative: string | null;
  imageUrl: string | null;
};

type PostCategory = 'DISCUSSION' | 'FANART' | 'COSPLAY' | 'MEME' | 'EDIT' | 'GENERAL';

export function PostComposer({
  apiBaseUrl,
  defaultMedia,
  onPosted,
}: {
  apiBaseUrl: string;
  defaultMedia?: { id: string; type: 'ANIME' | 'MANGA'; title: string } | null;
  onPosted?: (postId: string) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, accessToken, authFetch, loading } = useAuth();
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ postId: string } | null>(null);

  const [animeQuery, setAnimeQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<MediaItem[]>([]);
  const [mediaType, setMediaType] = useState<'ALL' | 'ANIME' | 'MANGA'>('ALL');
  const [attachedMedia, setAttachedMedia] = useState<{
    id: string;
    type: 'ANIME' | 'MANGA';
    title: string;
  } | null>(defaultMedia ?? null);
  const [category, setCategory] = useState<PostCategory>('GENERAL');
  const [characters, setCharacters] = useState<CharacterItem[]>([]);
  const [characterId, setCharacterId] = useState<string>('');
  const [characterLoading, setCharacterLoading] = useState(false);

  const searchUrl = useMemo(() => `${apiBaseUrl}/api/media/search`, [apiBaseUrl]);
  const timerRef = useRef<number | null>(null);
  const currentPath = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  useEffect(() => {
    setAttachedMedia(defaultMedia ?? null);
    setCharacterId('');
  }, [defaultMedia?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const q = animeQuery.trim();
    if (!q) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timerRef.current = window.setTimeout(async () => {
      try {
        const typeQs = mediaType !== 'ALL' ? `&type=${encodeURIComponent(mediaType)}` : '';
        const res = await fetch(`${searchUrl}?q=${encodeURIComponent(q)}&limit=6${typeQs}`, {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { items: MediaItem[] };
        setResults(json.items ?? []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [animeQuery, mediaType, searchUrl]);

  useEffect(() => {
    let canceled = false;
    async function run() {
      if (!attachedMedia?.id) {
        setCharacters([]);
        setCharacterId('');
        return;
      }
      setCharacterLoading(true);
      try {
        const res = await fetch(`${apiBaseUrl}/api/media/${attachedMedia.id}/characters?limit=50`, {
          cache: 'no-store',
        });
        const json = res.ok ? ((await res.json()) as { items?: CharacterItem[] }) : null;
        if (canceled) return;
        setCharacters(json?.items ?? []);
        setCharacterId((prev) => ((json?.items ?? []).some((c) => c.id === prev) ? prev : ''));
      } catch {
        if (canceled) return;
        setCharacters([]);
        setCharacterId('');
      } finally {
        if (!canceled) setCharacterLoading(false);
      }
    }
    void run();
    return () => {
      canceled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBaseUrl, attachedMedia?.id]);

  async function post() {
    if (saving) return;
    if (!accessToken) {
      router.push(buildLoginHref(currentPath));
      return;
    }

    if (!attachedMedia?.id) {
      setError('Select an anime or manga to post about.');
      return;
    }

    const bodyContent = content.trim();
    if (!bodyContent && !imageFile) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = imageFile
        ? await (async () => {
            if (
              !['image/jpeg', 'image/png', 'image/webp'].includes(imageFile.type) ||
              imageFile.size > 5 * 1024 * 1024
            ) {
              throw new Error('Image must be JPEG, PNG, or WebP and <= 5MB');
            }
            const form = new FormData();
            form.append('image', imageFile);
            if (bodyContent) form.append('content', bodyContent);
            form.append('mediaId', attachedMedia.id);
            form.append('category', category);
            if (characterId) form.append('characterId', characterId);
            return authFetch(`/api/posts/media`, { method: 'POST', body: form });
          })()
        : await authFetch(`/api/posts`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              content: bodyContent,
              mediaId: attachedMedia.id,
              category,
              characterId: characterId || undefined,
            }),
          });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }
      const json = (await res.json()) as { item?: { id: string } };
      const postId = json.item?.id ?? '';
      setContent('');
      setImageFile(null);
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
      setAnimeQuery('');
      setResults([]);
      setAttachedMedia(defaultMedia ?? null);
      setCharacterId('');
      if (postId) {
        setSuccess({ postId });
        onPosted?.(postId);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to post');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-semibold">Create post</div>
        <div className="text-xs text-white/50">
          {loading ? (
            'Loading...'
          ) : user ? (
            <>
              Posting as <span className="font-mono">@{user.username}</span>
            </>
          ) : (
            <>
              <a href={buildLoginHref(currentPath)} className="underline">
                Log in
              </a>{' '}
              to post
            </>
          )}
        </div>
      </div>

      {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}
      {success ? (
        <div className="mt-3 text-sm text-emerald-200">
          Posted.{' '}
          <a className="underline" href={`/post/${success.postId}`}>
            View post
          </a>
        </div>
      ) : null}

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="mt-3 w-full resize-none rounded-lg border border-white/10 bg-black/30 p-3 text-sm outline-none placeholder:text-white/30"
        placeholder="Share a reaction..."
        rows={3}
      />

      <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-semibold text-white/70">Attach image (optional)</div>
          {imageFile ? (
            <button
              onClick={() => {
                setImageFile(null);
                if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
                setImagePreviewUrl(null);
              }}
              className="text-xs text-white/60 hover:underline"
            >
              Remove
            </button>
          ) : null}
        </div>

        {imagePreviewUrl ? (
          <img
            src={imagePreviewUrl}
            alt="Selected image preview"
            className="mt-2 w-full rounded-lg border border-white/10 object-cover"
            style={{ maxHeight: 520 }}
          />
        ) : null}

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="mt-2 block w-full text-xs text-white/70 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-white/15"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            setError(null);
            if (!f) {
              setImageFile(null);
              if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
              setImagePreviewUrl(null);
              return;
            }
            setImageFile(f);
            if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
            setImagePreviewUrl(URL.createObjectURL(f));
          }}
        />
        <div className="mt-2 text-xs text-white/50">JPEG/PNG/WebP up to 5MB.</div>
      </div>

      <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-semibold text-white/70">Attach media (required)</div>
          {attachedMedia ? (
            <button
              onClick={() => {
                if (defaultMedia?.id) return;
                setAttachedMedia(null);
                setCharacterId('');
              }}
              className="text-xs text-white/60 hover:underline"
            >
              Clear
            </button>
          ) : null}
        </div>

        {attachedMedia ? (
          <div className="mt-2 text-sm">
            <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs text-white/70">
              Attached
            </span>{' '}
            <a
              href={`/${attachedMedia.type === 'MANGA' ? 'manga' : 'anime'}/${attachedMedia.id}`}
              className="hover:underline"
            >
              {attachedMedia.title}
            </a>
          </div>
        ) : (
          <>
            <div className="mt-2 flex items-center gap-2">
              <label className="text-xs text-white/60">Type</label>
              <select
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value as any)}
                className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-xs text-white outline-none"
              >
                <option value="ALL">All</option>
                <option value="ANIME">Anime</option>
                <option value="MANGA">Manga</option>
              </select>
            </div>
            <input
              value={animeQuery}
              onChange={(e) => setAnimeQuery(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm outline-none placeholder:text-white/30"
              placeholder="Search media to attach..."
            />
            {searching ? <div className="mt-2 text-xs text-white/50">Searching...</div> : null}
            {results.length ? (
              <div className="mt-2 grid grid-cols-1 gap-2">
                {results.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      setAttachedMedia({
                        id: a.id,
                        type: a.type,
                        title: a.titleEnglish ?? a.titleRomaji,
                      });
                      setCharacterId('');
                      setAnimeQuery('');
                      setResults([]);
                    }}
                    className="rounded-lg border border-white/10 bg-white/5 p-2 text-left text-sm hover:bg-white/10"
                  >
                    <div className="font-semibold">{a.titleEnglish ?? a.titleRomaji}</div>
                    <div className="text-xs text-white/60">
                      {a.type === 'MANGA' ? 'Manga' : 'Anime'} · {a.titleRomaji}
                    </div>
                  </button>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>

      {attachedMedia ? (
        <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
          <div className="text-xs font-semibold text-white/70">Character (optional)</div>
          {characterLoading ? (
            <div className="mt-2 text-xs text-white/50">Loading characters…</div>
          ) : characters.length === 0 ? (
            <div className="mt-2 text-xs text-white/50">
              No characters imported for this title yet.
            </div>
          ) : (
            <select
              value={characterId}
              onChange={(e) => setCharacterId(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm outline-none"
            >
              <option value="">No character</option>
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
      ) : null}

      <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
        <div className="text-xs font-semibold text-white/70">Category (optional)</div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as PostCategory)}
          className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm outline-none"
        >
          <option value="GENERAL">General</option>
          <option value="DISCUSSION">Discussion</option>
          <option value="FANART">Fanart</option>
          <option value="COSPLAY">Cosplay</option>
          <option value="MEME">Meme</option>
          <option value="EDIT">Edit</option>
        </select>
      </div>

      <div className="mt-3 flex justify-end">
        <button
          onClick={() => void post()}
          disabled={saving || !accessToken || !attachedMedia}
          className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
        >
          {saving ? 'Posting...' : 'Post'}
        </button>
      </div>
    </div>
  );
}
