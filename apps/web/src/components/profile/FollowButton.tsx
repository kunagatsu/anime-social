'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref } from '@/lib/auth';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useState } from 'react';

export function FollowButton({
  apiBaseUrl,
  profileId,
  initialFollowed,
}: {
  apiBaseUrl: string;
  profileId: string;
  initialFollowed: boolean;
}) {
  const { accessToken, user, authFetch } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPath = (() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  })();
  const [followed, setFollowed] = useState(initialFollowed);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let canceled = false;
    async function load() {
      if (!accessToken) return;
      try {
        const res = await authFetch(`/api/profile/${profileId}/summary`, { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as { followedByMe?: boolean };
        if (!canceled && typeof json.followedByMe === 'boolean') setFollowed(json.followedByMe);
      } catch {
        // ignore
      }
    }
    void load();
    return () => {
      canceled = true;
    };
  }, [accessToken, authFetch, profileId]);

  if (user?.id === profileId) return null;

  if (!accessToken) {
    return (
      <a
        href={buildLoginHref(currentPath)}
        className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15"
      >
        Log in to follow
      </a>
    );
  }

  async function toggle() {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch(`/api/profile/${profileId}/follow`, {
        method: followed ? 'DELETE' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setFollowed(!followed);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-2">
      {error ? <div className="text-xs text-red-200">{error}</div> : null}
      <button
        onClick={() => void toggle()}
        disabled={saving}
        className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
      >
        {followed ? 'Unfollow' : 'Follow'}
      </button>
    </div>
  );
}
