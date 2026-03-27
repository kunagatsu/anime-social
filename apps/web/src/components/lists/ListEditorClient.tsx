'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { buildLoginHref } from '@/lib/auth';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';

export function ListEditorClient({
  listId,
  ownerUserId,
  initialName,
  initialDescription,
  initialIsPublic,
}: {
  apiBaseUrl: string;
  listId: string;
  ownerUserId: string;
  initialName: string;
  initialDescription: string | null;
  initialIsPublic: boolean;
}) {
  const { accessToken, user, authFetch } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPath = (() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  })();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? '');
  const [isPublic, setIsPublic] = useState(initialIsPublic);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canEdit = Boolean(accessToken) && user?.id === ownerUserId;
  if (!accessToken) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-white/60">
        <a href={buildLoginHref(currentPath)} className="underline">
          Log in
        </a>{' '}
        to edit lists you own.
      </div>
    );
  }
  if (!canEdit) return null;

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch(`/api/custom-lists/${listId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          isPublic,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch(`/api/custom-lists/${listId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      window.location.href = `/profile/${ownerUserId}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
      <div className="text-sm font-semibold">Edit list</div>
      {error ? <div className="mt-3 text-sm text-red-200">{error}</div> : null}

      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="mt-3 w-full rounded-lg border border-white/10 bg-black/30 p-2 text-sm outline-none placeholder:text-white/30"
        placeholder="List name..."
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="mt-2 w-full resize-none rounded-lg border border-white/10 bg-black/30 p-2 text-sm outline-none placeholder:text-white/30"
        placeholder="Description (optional)..."
        rows={2}
      />
      <label className="mt-2 flex items-center gap-2 text-xs text-white/70">
        <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
        Public
      </label>

      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          onClick={() => void save()}
          disabled={saving}
          className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
        <button
          onClick={() => void remove()}
          disabled={saving}
          className="rounded-lg bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-100 hover:bg-red-500/20 disabled:opacity-60"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
