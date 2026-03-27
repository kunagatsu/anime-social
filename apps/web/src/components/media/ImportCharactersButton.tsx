'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref } from '@/lib/auth';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

export function ImportCharactersButton({
  apiBaseUrl,
  mediaId,
  disabled,
}: {
  apiBaseUrl: string;
  mediaId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { accessToken, authFetch } = useAuth();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const currentPath = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  async function run() {
    if (loading) return;
    if (!accessToken) {
      router.push(buildLoginHref(currentPath));
      return;
    }
    setLoading(true);
    setMessage(null);
    try {
      const res = await authFetch(`/api/import/media/${mediaId}/characters?limit=25`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { count?: number };
      setMessage(`Imported ${json.count ?? 0} characters.`);
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Failed to import characters');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-3">
      <button
        onClick={() => void run()}
        disabled={disabled || loading}
        className="rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/15 disabled:opacity-60"
      >
        {loading ? 'Importing...' : 'Import characters (AniList)'}
      </button>
      {message ? <div className="mt-2 text-xs text-white/60">{message}</div> : null}
      <div className="mt-2 text-xs text-white/50">
        Dev tool: imports characters for this title into the local DB.
      </div>
    </div>
  );
}
