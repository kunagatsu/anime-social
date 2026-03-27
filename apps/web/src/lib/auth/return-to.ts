export function sanitizeNext(next: string | null): string | null {
  if (!next) return null;
  const value = next.trim();
  if (!value) return null;
  if (value.length > 512) return null;

  // Only allow internal, relative paths.
  if (!value.startsWith('/')) return null;
  if (value.startsWith('//')) return null;
  if (value.includes('://')) return null;
  if (value.includes('\\')) return null;
  if (/[^\S\r\n]*[\r\n]/.test(value)) return null;
  if (value.includes('\0')) return null;

  return value;
}

export function buildLoginHref(nextPath: string | null) {
  const safe = sanitizeNext(nextPath);
  return safe ? `/login?next=${encodeURIComponent(safe)}` : '/login';
}

export function buildRegisterHref(nextPath: string | null) {
  const safe = sanitizeNext(nextPath);
  return safe ? `/register?next=${encodeURIComponent(safe)}` : '/register';
}
