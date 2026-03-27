import { useAuth } from '@/auth/AuthProvider';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/ui/AppHeader';
import { AppText as Text } from '@/components/ui/AppText';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pill } from '@/components/ui/Pill';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Link, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

type OnboardingMedia = {
  id: string;
  type: 'ANIME' | 'MANGA';
  slug: string;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImageUrl: string | null;
  averageScore: number | null;
  seasonLabel: string | null;
  pickedByMe: boolean;
};

type SuggestedUser = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  stats: { posts: number; followers: number };
  followedByMe: boolean;
};

type OnboardingOptions = {
  media: OnboardingMedia[];
  suggestedUsers: SuggestedUser[];
};

export default function OnboardingScreen() {
  const router = useRouter();
  const { accessToken, user, authFetch, refreshMe } = useAuth();

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [options, setOptions] = useState<OnboardingOptions | null>(null);
  const [selectedMediaIds, setSelectedMediaIds] = useState<string[]>([]);
  const [selectedFollowIds, setSelectedFollowIds] = useState<string[]>([]);

  const progressLabel = useMemo(() => {
    if (step === 0) return 'Step 1 / 3';
    if (step === 1) return 'Step 2 / 3';
    return 'Step 3 / 3';
  }, [step]);

  useEffect(() => {
    if (!accessToken) {
      router.replace('/login');
      return;
    }
    if (user?.onboardingCompleted) {
      router.replace('/');
    }
  }, [accessToken, router, user?.onboardingCompleted]);

  async function loadOptions() {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/onboarding/options', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as OnboardingOptions;
      setOptions(json);
      setSelectedMediaIds(json.media.filter((m) => m.pickedByMe).map((m) => m.id));
      setSelectedFollowIds(json.suggestedUsers.filter((u) => u.followedByMe).map((u) => u.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load onboarding options');
      setOptions(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (step === 0) return;
    if (options) return;
    void loadOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function toggleMedia(id: string) {
    setSelectedMediaIds((prev) => {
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
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mediaIds: selectedMediaIds,
          followUserIds: selectedFollowIds,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await refreshMe();
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to complete onboarding');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <View style={{ gap: 16 }}>
        <AppHeader
          title="Welcome"
          subtitle="Pick a few favorites to shape your first feed."
          showBack={false}
          right={<Pill text={progressLabel} />}
        />

        {error ? <Callout kind="error" text={error} /> : null}

        {step === 0 ? (
          <>
            <Card>
              <View style={{ gap: 8 }}>
                <Text style={{ fontWeight: '900' }}>anime + manga social</Text>
                <Text style={{ opacity: 0.8 }}>
                  Follow people, track what you're watching/reading, and post quick reactions.
                </Text>
                <Text style={{ opacity: 0.75 }}>You can change your list and follows later.</Text>
              </View>
            </Card>

            <PrimaryButton label="Get started" onPress={() => setStep(1)} />
            <Pressable onPress={() => void finish()} disabled={saving}>
              <Text style={{ opacity: 0.8, fontWeight: '800' }}>Skip for now</Text>
            </Pressable>
          </>
        ) : null}

        {step === 1 ? (
          <>
            {loading ? <ActivityIndicator /> : null}
            {!loading && !options ? (
              <EmptyState
                title="Can't load onboarding options"
                description="Make sure the API is running and you're logged in."
                action={<PrimaryButton label="Retry" onPress={() => void loadOptions()} />}
              />
            ) : null}

            {options ? (
              <>
                <SectionHeader
                  title={`Pick favorites (${selectedMediaIds.length}/6)`}
                  right={
                    <Link href="/search">
                      <Text style={{ opacity: 0.85, fontWeight: '800' }}>Search</Text>
                    </Link>
                  }
                />

                <View style={{ gap: 10 }}>
                  {options.media.map((m) => {
                    const selected = selectedMediaIds.includes(m.id);
                    const title = m.titleEnglish ?? m.titleRomaji;
                    return (
                      <Pressable key={m.id} onPress={() => toggleMedia(m.id)}>
                        <Card>
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              gap: 10,
                            }}
                          >
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text style={{ fontWeight: '900' }}>{title}</Text>
                              <Text style={{ opacity: 0.75 }}>
                                {m.type === 'MANGA' ? 'Manga' : (m.seasonLabel ?? m.titleRomaji)}
                              </Text>
                            </View>
                            <Pill text={selected ? 'Selected' : 'Tap to add'} />
                          </View>
                        </Card>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={{ gap: 8 }}>
                  <Text style={{ opacity: 0.75 }}>
                    Tip: pick 3+ to make your home feed feel personal.
                  </Text>
                  <PrimaryButton label="Continue" onPress={() => setStep(2)} />
                  <Pressable onPress={() => setStep(2)}>
                    <Text style={{ opacity: 0.8, fontWeight: '800' }}>Skip favorites</Text>
                  </Pressable>
                </View>
              </>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <>
            {loading ? <ActivityIndicator /> : null}
            {options ? (
              <>
                <SectionHeader title="Suggested users (optional)" />
                <View style={{ gap: 10 }}>
                  {options.suggestedUsers.map((u) => {
                    const selected = selectedFollowIds.includes(u.id);
                    return (
                      <Pressable key={u.id} onPress={() => toggleFollow(u.id)}>
                        <Card>
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              gap: 10,
                            }}
                          >
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text style={{ fontWeight: '900' }}>
                                {u.displayName ?? `@${u.username}`}
                              </Text>
                              <Text style={{ opacity: 0.75 }}>@{u.username}</Text>
                              {u.bio ? <Text style={{ opacity: 0.8 }}>{u.bio}</Text> : null}
                              <Text style={{ opacity: 0.7, marginTop: 4 }}>
                                {u.stats.posts} posts · {u.stats.followers} followers
                              </Text>
                            </View>
                            <Pill text={selected ? 'Follow' : 'Tap'} />
                          </View>
                        </Card>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={{ gap: 10 }}>
                  <PrimaryButton label="Finish" onPress={() => void finish()} loading={saving} />
                  <Pressable onPress={() => void finish()} disabled={saving}>
                    <Text style={{ opacity: 0.8, fontWeight: '800' }}>Skip suggested users</Text>
                  </Pressable>
                </View>
              </>
            ) : null}
          </>
        ) : null}
      </View>
    </Screen>
  );
}
