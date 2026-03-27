'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref } from '@/lib/auth';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

type ActivityItem = {
  id: string;
  type: 'POST_LIKED' | 'POST_COMMENTED' | 'USER_FOLLOWED';
  createdAt: string;
  readAt: string | null;
  actor: { id: string; username: string; displayName: string | null; avatarUrl: string | null };
  post: {
    id: string;
    anime: { id: string; slug: string; titleRomaji: string; titleEnglish: string | null } | null;
  } | null;
  comment: { id: string; content: string } | null;
};

export default function ActivityPage() {
  const router = useRouter();
  const pathname = usePathname();
  const loginHref = useMemo(() => buildLoginHref(pathname), [pathname]);
  const { user, loading, authFetch } = useAuth();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [items, setItems] = useState<ActivityItem[]>([]);

  async function load() {
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      const res = await authFetch('/api/activity?limit=60', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { unreadCount: number; items: ActivityItem[] };
      setUnreadCount(Number(json.unreadCount) || 0);
      setItems((json.items ?? []) as ActivityItem[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
      setUnreadCount(0);
      setItems([]);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!user) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function markAllRead() {
    if (!user) {
      router.push(loginHref);
      return;
    }
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await authFetch('/api/activity/read-all', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  async function openItem(a: ActivityItem) {
    if (!user) {
      router.push(loginHref);
      return;
    }
    try {
      if (!a.readAt) await authFetch(`/api/activity/${a.id}/read`, { method: 'POST' });
    } catch {
      // ignore
    }
    if (a.type === 'USER_FOLLOWED') router.push(`/profile/${a.actor.id}`);
    else if (a.post?.id) router.push(`/post/${a.post.id}`);
    else router.push(`/profile/${a.actor.id}`);
  }

  if (loading) {
    return <div className="text-sm text-white/60">Loading…</div>;
  }

  if (!user) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="text-lg font-semibold">Inbox</div>
        <div className="mt-2 text-sm text-white/70">
          Log in to see likes, comments, and follows.
        </div>
        <div className="mt-4">
          <Link
            href={loginHref}
            className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15"
          >
            Log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Inbox</h1>
          <div className="mt-1 text-sm text-white/60">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up.'}
          </div>
        </div>
        <button
          onClick={() => void markAllRead()}
          disabled={busy || unreadCount === 0}
          className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
        >
          Mark all read
        </button>
      </div>

      {error ? <div className="text-sm text-red-200">{error}</div> : null}

      {busy && items.length === 0 ? <div className="text-sm text-white/60">Loading…</div> : null}

      {!busy && items.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-6">
          <div className="text-sm font-semibold">No activity yet</div>
          <div className="mt-2 text-sm text-white/70">
            When people like/comment/follow, it shows up here.
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        {items.map((a) => {
          const actorLabel = a.actor.displayName ?? `@${a.actor.username}`;
          const line =
            a.type === 'POST_LIKED'
              ? `${actorLabel} liked your post`
              : a.type === 'POST_COMMENTED'
                ? `${actorLabel} commented on your post`
                : `${actorLabel} followed you`;

          const context =
            a.type !== 'USER_FOLLOWED'
              ? a.post?.anime
                ? `Anime: ${a.post.anime.titleEnglish ?? a.post.anime.titleRomaji}`
                : null
              : null;

          return (
            <button
              key={a.id}
              onClick={() => void openItem(a)}
              className={`w-full rounded-xl border p-4 text-left hover:bg-white/5 ${
                a.readAt ? 'border-white/10 bg-white/5' : 'border-emerald-400/20 bg-emerald-400/5'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{line}</div>
                  {context ? <div className="mt-1 text-xs text-white/60">{context}</div> : null}
                  {a.comment?.content ? (
                    <div className="mt-2 line-clamp-2 text-sm text-white/80">
                      “{a.comment.content}”
                    </div>
                  ) : null}
                  <div className="mt-2 text-xs text-white/60">
                    {new Date(a.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-white/70">
                  {a.readAt ? 'Read' : 'Unread'}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
