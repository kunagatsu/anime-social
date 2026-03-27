'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { sanitizeNext } from '@/lib/auth';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';

export function OnboardingGate() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuth();

  const safeNext = useMemo(() => sanitizeNext(pathname), [pathname]);

  useEffect(() => {
    if (loading) return;
    if (!user) return;
    if (user.onboardingCompleted) return;
    if (pathname === '/onboarding' || pathname === '/login' || pathname === '/register') return;

    router.replace(safeNext ? `/onboarding?next=${encodeURIComponent(safeNext)}` : '/onboarding');
  }, [loading, pathname, router, safeNext, user]);

  return null;
}
