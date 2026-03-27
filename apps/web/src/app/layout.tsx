import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { OnboardingGate } from '@/components/auth/OnboardingGate';
import { WebNav } from '@/components/nav/WebNav';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'anime-social',
  description: 'A social app centered around anime.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-black text-white">
        <AuthProvider>
          <div className="min-h-screen">
            <Suspense fallback={null}>
              <WebNav />
            </Suspense>
            <Suspense fallback={null}>
              <OnboardingGate />
            </Suspense>
            <Suspense fallback={null}>
              <main className="mx-auto max-w-5xl px-6 pb-28 pt-8">{children}</main>
            </Suspense>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
