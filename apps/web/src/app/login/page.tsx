'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildRegisterHref, sanitizeNext } from '@/lib/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

export default function LoginPage() {
  const router = useRouter();
  const safeNext = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return sanitizeNext(new URLSearchParams(window.location.search).get('next'));
  }, []);
  const { login, user } = useAuth();
  const [email, setEmail] = useState('akira@local.test');
  const [password, setPassword] = useState('akira12345');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (user) {
    const continueHref = user.onboardingCompleted
      ? (safeNext ?? '/')
      : safeNext
        ? `/onboarding?next=${encodeURIComponent(safeNext)}`
        : '/onboarding';
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="text-sm font-semibold">You are logged in</div>
        <div className="mt-2 text-sm text-white/70">
          Signed in as <span className="font-mono">@{user.username}</span>.
        </div>
        <div className="mt-4 flex items-center gap-3 text-sm">
          <Link
            href={continueHref}
            className="rounded-lg bg-white/10 px-3 py-2 font-semibold hover:bg-white/15"
          >
            Continue
          </Link>
          <Link href="/" className="text-white/70 hover:underline">
            Home
          </Link>
        </div>
      </div>
    );
  }

  async function submit() {
    if (saving) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const session = await login({ email, password });
      setSuccess('Logged in.');
      if (!session.user.onboardingCompleted) {
        router.replace(
          safeNext ? `/onboarding?next=${encodeURIComponent(safeNext)}` : '/onboarding',
        );
      } else {
        router.replace(safeNext ?? '/');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="text-lg font-semibold">Log in</div>
        <div className="mt-2 text-sm text-white/60">Email + password (MVP).</div>

        {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}
        {success ? <div className="mt-3 text-sm text-emerald-200">{success}</div> : null}

        <label className="mt-4 block text-xs text-white/60">
          Email
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white outline-none"
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>

        <label className="mt-3 block text-xs text-white/60">
          Password
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white outline-none"
            placeholder="Password"
            autoComplete="current-password"
          />
        </label>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            onClick={() => void submit()}
            disabled={saving}
            className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
          >
            {saving ? 'Logging in...' : 'Log in'}
          </button>
          <a href={buildRegisterHref(safeNext)} className="text-sm text-white/70 hover:underline">
            Create account
          </a>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-white/70">
        <div className="font-semibold text-white/85">Seeded demo accounts</div>
        <div className="mt-2 font-mono text-xs">
          akira / akira12345
          <br />
          mika / mika12345
          <br />
          ren / ren12345
          <br />
          sora / sora12345
        </div>
      </div>
    </div>
  );
}
