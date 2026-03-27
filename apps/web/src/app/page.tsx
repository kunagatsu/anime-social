import { DiscoveryClient } from '@/components/discovery/DiscoveryClient';
import { FeedClient } from '@/components/feed/FeedClient';
import { getApiBaseUrl } from '@/lib/api/client';

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export default function HomePage() {
  const base = getApiBaseUrl();
  const statusPromise = getJson<{
    devUserId: string;
    hasSeedData: boolean;
    suggested?: {
      anime?: { id: string; titleRomaji: string; titleEnglish: string | null } | null;
      customList?: { id: string; name: string } | null;
    };
  }>(`${base}/api/dev/status`);
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h1 className="text-2xl font-semibold">Home</h1>
        <p className="mt-2 text-white/70">
          Anime-first social MVP. Log in to post, like, comment, follow, and manage your lists.
        </p>
        <SeedHint base={base} statusPromise={statusPromise} />
      </div>

      <DiscoveryClient apiBaseUrl={base} />
      <FeedClient apiBaseUrl={base} />
    </div>
  );
}

async function SeedHint({
  base,
  statusPromise,
}: {
  base: string;
  statusPromise: Promise<{
    devUserId: string;
    hasSeedData: boolean;
    suggested?: {
      anime?: { id: string; titleRomaji: string; titleEnglish: string | null } | null;
      customList?: { id: string; name: string } | null;
    };
  } | null>;
}) {
  const status = await statusPromise;

  if (!status || !status.hasSeedData) {
    return (
      <p className="mt-3 text-xs text-white/50">
        Seed demo data: <span className="font-mono">POST {base}/api/dev/seed</span> · Check:{' '}
        <span className="font-mono">GET {base}/api/dev/status</span>
      </p>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
      <a
        href="/login?next=%2F"
        className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-white/80 hover:bg-black/25"
      >
        Log in to interact
      </a>
      {status.suggested?.anime ? (
        <a
          href={`/anime/${status.suggested.anime.id}`}
          className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-white/80 hover:bg-black/25"
        >
          Explore anime: {status.suggested.anime.titleEnglish ?? status.suggested.anime.titleRomaji}
        </a>
      ) : null}
      {status.suggested?.customList ? (
        <a
          href={`/lists/${status.suggested.customList.id}`}
          className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-white/80 hover:bg-black/25"
        >
          Explore list: {status.suggested.customList.name}
        </a>
      ) : null}
    </div>
  );
}
