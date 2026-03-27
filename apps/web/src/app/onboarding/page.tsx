'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { sanitizeNext } from '@/lib/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

type OnboardingAnime = {
  id: string;
  slug: string;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImageUrl: string | null;
  averageScore: number | null;
  pickedByMe: boolean;
};

type SuggestedUser = {
  id: string;
  username: string;
  displayName: string | null;
  bio: string | null;
  stats: { posts: number; followers: number };
  followedByMe: boolean;
};

type OnboardingOptions = {
  anime: OnboardingAnime[];
  suggestedUsers: SuggestedUser[];
};

export default function OnboardingPage() {
  const router = useRouter();
  const safeNext = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return sanitizeNext(new URLSearchParams(window.location.search).get('next'));
  }, []);

  const { user, loading, authFetch, refreshMe } = useAuth();

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [options, setOptions] = useState<OnboardingOptions | null>(null);
  const [selectedAnimeIds, setSelectedAnimeIds] = useState<string[]>([]);
  const [selectedFollowIds, setSelectedFollowIds] = useState<string[]>([]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(safeNext ?? '/onboarding')}`);
      return;
    }
    if (user.onboardingCompleted) {
      router.replace(safeNext ?? '/');
    }
  }, [loading, router, safeNext, user]);

  async function loadOptions() {
    setBusy(true);
    setError(null);
    try {
      const res = await authFetch('/api/onboarding/options', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as OnboardingOptions;
      setOptions(json);
      setSelectedAnimeIds(json.anime.filter((a) => a.pickedByMe).map((a) => a.id));
      setSelectedFollowIds(json.suggestedUsers.filter((u) => u.followedByMe).map((u) => u.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load options');
      setOptions(null);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!user || user.onboardingCompleted) return;
    if (step === 0) return;
    if (options) return;
    void loadOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, user?.id]);

  function toggleAnime(id: string) {
    setSelectedAnimeIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 6) return prev;
      return [...prev, id];
    });
  }

  function toggleFollow(id: string) {
    setSelectedFollowIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function finish() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await authFetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ animeIds: selectedAnimeIds, followUserIds: selectedFollowIds }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await refreshMe();
      router.replace(safeNext ?? '/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to complete onboarding');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-semibold">Welcome</div>
            <div className="mt-1 text-sm text-white/60">Set up your taste in under a minute.</div>
          </div>
          <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-white/70">
            Step {step + 1} / 3
          </div>
        </div>

        {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}

        {step === 0 ? (
          <div className="mt-4 space-y-3">
            <div className="text-sm text-white/75">
              Pick a few anime you like and optionally follow a couple people. This lightly shapes
              your first feed (no recommendation engine).
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setStep(1)}
                className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15"
              >
                Get started
              </button>
              <button
                onClick={() => void finish()}
                disabled={busy}
                className="text-sm text-white/70 hover:underline disabled:opacity-60"
              >
                Skip for now
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {step === 1 ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">
              Pick favorites ({selectedAnimeIds.length}/6)
            </div>
            <Link href="/search" className="text-sm text-white/70 hover:underline">
              Search
            </Link>
          </div>
          <div className="mt-2 text-sm text-white/60">
            Tip: pick 3+ for a more personal home feed.
          </div>

          {busy && !options ? <div className="mt-4 text-sm text-white/70">Loading…</div> : null}
          {!busy && !options ? (
            <div className="mt-4">
              <button
                onClick={() => void loadOptions()}
                className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15"
              >
                Retry
              </button>
            </div>
          ) : null}

          {options ? (
            <div className="mt-4 grid grid-cols-1 gap-2">
              {options.anime.map((a) => {
                const selected = selectedAnimeIds.includes(a.id);
                return (
                  <button
                    key={a.id}
                    onClick={() => toggleAnime(a.id)}
                    className="rounded-lg border border-white/10 bg-black/20 p-3 text-left hover:bg-black/25"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">
                          {a.titleEnglish ?? a.titleRomaji}
                        </div>
                        <div className="truncate text-xs text-white/60">{a.titleRomaji}</div>
                      </div>
                      <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-white/70">
                        {selected ? 'Selected' : 'Tap to add'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={() => setStep(2)}
              className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15"
            >
              Continue
            </button>
            <button onClick={() => setStep(2)} className="text-sm text-white/70 hover:underline">
              Skip favorites
            </button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="text-sm font-semibold">Suggested users (optional)</div>
          <div className="mt-2 text-sm text-white/60">Follow 1–3 to make your feed feel alive.</div>

          {options ? (
            <div className="mt-4 space-y-2">
              {options.suggestedUsers.map((u) => {
                const selected = selectedFollowIds.includes(u.id);
                return (
                  <button
                    key={u.id}
                    onClick={() => toggleFollow(u.id)}
                    className="w-full rounded-lg border border-white/10 bg-black/20 p-3 text-left hover:bg-black/25"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold">
                          {u.displayName ?? `@${u.username}`}
                        </div>
                        <div className="text-xs text-white/60">@{u.username}</div>
                        {u.bio ? <div className="mt-1 text-xs text-white/75">{u.bio}</div> : null}
                        <div className="mt-2 text-xs text-white/60">
                          {u.stats.posts} posts | {u.stats.followers} followers
                        </div>
                      </div>
                      <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-white/70">
                        {selected ? 'Follow' : 'Tap'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 text-sm text-white/70">Loading…</div>
          )}

          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={() => void finish()}
              disabled={busy}
              className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
            >
              {busy ? 'Finishing…' : 'Finish'}
            </button>
            <button
              onClick={() => void finish()}
              disabled={busy}
              className="text-sm text-white/70 hover:underline disabled:opacity-60"
            >
              Finish without following
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
