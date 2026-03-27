import { getApiBaseUrl } from '@/lib/api/client';
import Link from 'next/link';

type Character = {
  id: string;
  slug: string;
  name: string;
  nameNative: string | null;
  description: string | null;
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

type PostItem = {
  id: string;
  content: string;
  imageUrl: string | null;
  category: 'DISCUSSION' | 'FANART' | 'COSPLAY' | 'MEME' | 'EDIT' | 'GENERAL';
  createdAt: string;
  author: { id: string; username: string; displayName: string | null; avatarUrl: string | null };
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  media: Character['media'];
  character: { id: string; slug: string; name: string; imageUrl: string | null } | null;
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

export default async function CharacterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = getApiBaseUrl();

  const characterRes = await getJson<{ item: Character }>(`${base}/api/characters/${id}`);
  const postsRes = await getJson<{ items: PostItem[] }>(
    `${base}/api/characters/${id}/posts?limit=30&sort=recent`,
  );

  if (!characterRes) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-xl font-semibold">Character</h1>
        <p className="mt-2 text-white/70">Not found.</p>
      </div>
    );
  }

  const c = characterRes.item;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-2xl font-semibold">{c.name}</div>
            {c.nameNative ? <div className="mt-1 text-sm text-white/60">{c.nameNative}</div> : null}
          </div>
          <Link
            href={`/${c.media.type === 'MANGA' ? 'manga' : 'anime'}/${c.media.id}`}
            className="rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-xs text-white/70 hover:underline"
          >
            Back to {c.media.titleEnglish ?? c.media.titleRomaji}
          </Link>
        </div>

        {c.description ? (
          <div className="mt-4 whitespace-pre-wrap text-sm text-white/80">{c.description}</div>
        ) : null}
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="text-sm font-semibold">Posts about {c.name}</div>
        <div className="mt-4 space-y-3">
          {postsRes?.items?.map((p) => (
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
                <Link
                  href={`/${p.media.type === 'MANGA' ? 'manga' : 'anime'}/${p.media.id}`}
                  className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 hover:underline"
                >
                  {p.media.titleEnglish ?? p.media.titleRomaji}
                </Link>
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
                    src={`${base}${p.imageUrl}`}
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
          {postsRes?.items?.length === 0 ? (
            <div className="text-sm text-white/60">No posts for this character yet.</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
