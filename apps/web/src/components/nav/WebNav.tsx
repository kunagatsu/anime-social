'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref, buildRegisterHref } from '@/lib/auth';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

function NavLink({ href, label, badge }: { href: string; label: string; badge?: number }) {
  const pathname = usePathname();
  const active = pathname === href;
  return (
    <Link
      href={href}
      className={`rounded-lg px-3 py-2 text-center font-semibold hover:bg-white/10 ${
        active ? 'bg-white/15 text-white' : 'bg-white/5 text-white/85'
      }`}
    >
      <span className="inline-flex items-center justify-center gap-2">
        <span>{label}</span>
        {badge && badge > 0 ? (
          <span className="rounded-full bg-red-500/90 px-2 py-0.5 text-[10px] font-bold text-white">
            {badge > 99 ? '99+' : badge}
          </span>
        ) : null}
      </span>
    </Link>
  );
}

export function WebNav() {
  const router = useRouter();
  const { user, loading, logout, apiBaseUrl, accessToken } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const currentPath = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);
  const loginHref = useMemo(() => buildLoginHref(currentPath), [currentPath]);
  const registerHref = useMemo(() => buildRegisterHref(currentPath), [currentPath]);

  useEffect(() => {
    let canceled = false;
    async function fetchUnread() {
      if (!accessToken || !user) {
        setUnreadCount(0);
        return;
      }
      try {
        const res = await fetch(`${apiBaseUrl}/api/activity/unread-count`, {
          headers: { authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('bad');
        const json = (await res.json()) as { unreadCount: number };
        if (!canceled) setUnreadCount(Number(json.unreadCount) || 0);
      } catch {
        if (!canceled) setUnreadCount(0);
      }
    }

    void fetchUnread();
    const id = accessToken && user ? window.setInterval(() => void fetchUnread(), 20000) : null;
    return () => {
      canceled = true;
      if (id) window.clearInterval(id);
    };
  }, [accessToken, apiBaseUrl, user?.id]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-semibold">
            anime-social
          </Link>
          <div className="flex items-center gap-3 text-sm">
            {loading ? (
              <div className="text-xs text-white/50">Loading...</div>
            ) : user ? (
              <>
                <Link
                  href={`/profile/${user.id}`}
                  className="text-xs text-white/70 hover:underline"
                >
                  @{user.username}
                </Link>
                <button
                  onClick={() => {
                    logout();
                    router.push(loginHref);
                  }}
                  className="rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/15"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  href={loginHref}
                  className="rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/15"
                >
                  Log in
                </Link>
                <Link href={registerHref} className="text-xs text-white/70 hover:underline">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-black/80 backdrop-blur">
        <div className="mx-auto grid max-w-5xl grid-cols-4 gap-2 px-6 py-3 text-sm">
          <NavLink href="/" label="Home" />
          <NavLink href="/search" label="Search" />
          {user ? (
            <NavLink href="/activity" label="Inbox" badge={unreadCount} />
          ) : (
            <NavLink href={loginHref} label="Inbox" />
          )}
          {user ? (
            <NavLink href={`/profile/${user.id}`} label="Profile" />
          ) : (
            <NavLink href={loginHref} label="Profile" />
          )}
        </div>
      </nav>
    </>
  );
}
