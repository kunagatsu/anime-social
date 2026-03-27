'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref, sanitizeNext } from '@/lib/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

export default function RegisterPage() {
  const router = useRouter();
  const safeNext = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return sanitizeNext(new URLSearchParams(window.location.search).get('next'));
  }, []);
  const { register, user } = useAuth();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      const dto: { username: string; email: string; password: string; displayName?: string } = {
        username,
        email,
        password,
      };
      const dn = displayName.trim();
      if (dn) dto.displayName = dn;
      const session = await register(dto);
      setSuccess('Account created.');
      if (!session.user.onboardingCompleted) {
        router.replace(
          safeNext ? `/onboarding?next=${encodeURIComponent(safeNext)}` : '/onboarding',
        );
      } else {
        router.replace(safeNext ?? '/');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Register failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="text-lg font-semibold">Register</div>
        <div className="mt-2 text-sm text-white/60">Create an account (MVP).</div>

        {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}
        {success ? <div className="mt-3 text-sm text-emerald-200">{success}</div> : null}

        <label className="mt-4 block text-xs text-white/60">
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white outline-none"
            placeholder="e.g. yuki"
            autoComplete="username"
          />
        </label>

        <label className="mt-3 block text-xs text-white/60">
          Display name (optional)
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm text-white outline-none"
            placeholder="e.g. Yuki"
          />
        </label>

        <label className="mt-3 block text-xs text-white/60">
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
            placeholder="At least 8 characters"
            autoComplete="new-password"
          />
        </label>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            onClick={() => void submit()}
            disabled={saving}
            className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
          >
            {saving ? 'Creating...' : 'Create account'}
          </button>
          <a href={buildLoginHref(safeNext)} className="text-sm text-white/70 hover:underline">
            Already have an account?
          </a>
        </div>
      </div>
    </div>
  );
}
