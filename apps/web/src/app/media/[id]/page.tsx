import { AddToCustomList } from '@/components/anime/AddToCustomList';
import { PostComposer } from '@/components/post/PostComposer';
import { MediaListEntryEditor } from '@/components/media/MediaListEntryEditor';
import { MediaHubPostsClient } from '@/components/media/MediaHubPostsClient';
import { ImportCharactersButton } from '@/components/media/ImportCharactersButton';
import { getApiBaseUrl } from '@/lib/api/client';
import Link from 'next/link';

type Media = {
  id: string;
  type: 'ANIME' | 'MANGA';
  slug: string;
  titleRomaji: string;
  titleEnglish: string | null;
  titleNative: string | null;
  synopsis: string | null;
  status: string | null;
  averageScore: number | null;
  seasonLabel?: string | null;
  details?: any;
  community?: {
    postCount: number;
    listEntryCount: number;
    completedCount: number;
    avgUserScore: number | null;
  };
  featuredCharacters?: Array<{
    id: string;
    slug: string;
    name: string;
    nameNative: string | null;
    imageUrl: string | null;
  }>;
};

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export default async function MediaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = getApiBaseUrl();

  const mediaRes = await getJson<{ item: Media }>(`${base}/api/media/${id}`);

  if (!mediaRes) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-xl font-semibold">Media</h1>
        <p className="mt-2 text-white/70">Not found.</p>
      </div>
    );
  }

  const m = mediaRes.item;
  const kindLabel = m.type === 'MANGA' ? 'Manga' : 'Anime';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-2xl font-semibold">{m.titleEnglish ?? m.titleRomaji}</div>
            <div className="mt-1 text-sm text-white/60">{m.titleRomaji}</div>
          </div>
          <span className="shrink-0 rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-xs text-white/70">
            {kindLabel}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/60">
          {m.seasonLabel ? (
            <span className="rounded-md border border-white/10 bg-black/20 px-2 py-1">
              {m.seasonLabel}
            </span>
          ) : null}
          {typeof m.averageScore === 'number' ? (
            <span className="rounded-md border border-white/10 bg-black/20 px-2 py-1">
              score {m.averageScore}
            </span>
          ) : null}
          {typeof m.community?.avgUserScore === 'number' ? (
            <span className="rounded-md border border-white/10 bg-black/20 px-2 py-1">
              user avg {Math.round(m.community.avgUserScore)}
            </span>
          ) : null}
        </div>

        {m.community ? (
          <div className="mt-3 text-sm text-white/70">
            Community: {m.community.postCount} posts / {m.community.listEntryCount} list entries /{' '}
            {m.community.completedCount} completed
          </div>
        ) : null}

        {m.synopsis ? (
          <div className="mt-4 whitespace-pre-wrap text-sm text-white/80">{m.synopsis}</div>
        ) : null}
      </div>

      <MediaListEntryEditor mediaId={id} mediaType={m.type} />
      <AddToCustomList apiBaseUrl={base} mediaId={id} />

      <PostComposer
        apiBaseUrl={base}
        defaultMedia={{ id, type: m.type, title: m.titleEnglish ?? m.titleRomaji }}
      />

      {m.featuredCharacters?.length ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="text-sm font-semibold">Featured characters</div>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {m.featuredCharacters.map((c) => (
              <Link
                key={c.id}
                href={`/characters/${c.id}`}
                className="rounded-lg border border-white/10 bg-black/20 p-4 hover:bg-black/25"
              >
                <div className="text-sm font-semibold">{c.name}</div>
                {c.nameNative ? (
                  <div className="mt-1 text-xs text-white/60">{c.nameNative}</div>
                ) : null}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {!m.featuredCharacters?.length ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="text-sm font-semibold">Characters</div>
          <div className="mt-2 text-sm text-white/70">
            No characters imported for this title yet.
          </div>
          <ImportCharactersButton apiBaseUrl={base} mediaId={id} />
        </div>
      ) : null}

      <MediaHubPostsClient apiBaseUrl={base} mediaId={id} kindLabel={kindLabel} />
    </div>
  );
}
