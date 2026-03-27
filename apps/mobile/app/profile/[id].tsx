import { useAuth } from '@/auth/AuthProvider';
import { BottomNav } from '@/components/BottomNav';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/ui/AppHeader';
import { AppText as Text } from '@/components/ui/AppText';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pill } from '@/components/ui/Pill';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';

type MediaPreview = {
  id: string;
  type: 'ANIME' | 'MANGA';
  slug: string;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImageUrl: string | null;
};

type MediaListStatus = 'IN_PROGRESS' | 'COMPLETED' | 'DROPPED' | 'PLANNED';

type ProfileSummary = {
  user: {
    id: string;
    username: string;
    displayName: string | null;
    bio: string | null;
    avatarUrl: string | null;
    bannerUrl: string | null;
    accentColor: string | null;
  };
  stats: { followers: number; following: number; posts: number };
  listCounts: {
    ANIME: Record<MediaListStatus, number>;
    MANGA: Record<MediaListStatus, number>;
  };
  highlightedMedia: Array<{
    media: MediaPreview;
    status: MediaListStatus;
    score: number | null;
    progress: number | null;
    updatedAt: string;
  }>;
  onboardingPicksPreview: MediaPreview[];
  customListsCount: number;
  publicCustomListsPreview: Array<{
    id: string;
    name: string;
    description: string | null;
    isPublic: boolean;
    itemCount: number;
    previewMedia: MediaPreview[];
  }>;
  followedByMe: boolean;
  fandom?: {
    topMediaPostedAbout: Array<{ media: MediaPreview; postCount: number }>;
    topCharactersPostedAbout: Array<{
      character: {
        id: string;
        slug: string;
        name: string;
        imageUrl: string | null;
        media: MediaPreview;
      };
      postCount: number;
    }>;
  };
};

type PostItem = {
  id: string;
  content: string;
  imageUrl: string | null;
  createdAt: string;
  media: MediaPreview | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

type CustomList = {
  id: string;
  name: string;
  description: string | null;
  isPublic: boolean;
  itemCount: number;
  previewMedia: MediaPreview[];
};

function mediaHref(m: MediaPreview) {
  return {
    pathname: m.type === 'MANGA' ? '/manga/[id]' : '/anime/[id]',
    params: { id: m.id },
  } as const;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { apiBaseUrl, accessToken, user, authFetch, logout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [savingFollow, setSavingFollow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ProfileSummary | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [lists, setLists] = useState<CustomList[]>([]);

  const isMe = Boolean(summary?.user?.id) && user?.id === summary?.user?.id;
  const showFollow = Boolean(summary?.user?.id) && user?.id && user?.id !== summary?.user?.id;

  const title = useMemo(() => {
    if (!summary) return 'Profile';
    return summary.user.displayName ?? `@${summary.user.username}`;
  }, [summary]);

  useEffect(() => {
    let canceled = false;
    async function run() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const [sRes, pRes, lRes] = await Promise.all([
          authFetch(`/api/profile/${id}/summary`, { cache: 'no-store' }),
          authFetch(`/api/users/${id}/posts?limit=10`, { cache: 'no-store' }),
          authFetch(`/api/profile/${id}/custom-lists`, { cache: 'no-store' }),
        ]);

        const sJson = sRes.ok ? ((await sRes.json()) as ProfileSummary) : null;
        const pJson = pRes.ok ? ((await pRes.json()) as { items?: PostItem[] }) : null;
        const lJson = lRes.ok ? ((await lRes.json()) as { items?: CustomList[] }) : null;

        if (canceled) return;
        setSummary(sJson);
        setPosts((pJson?.items ?? []) as PostItem[]);
        setLists((lJson?.items ?? []) as CustomList[]);
      } catch (e) {
        if (canceled) return;
        setError(e instanceof Error ? e.message : 'Failed to load profile');
        setSummary(null);
        setPosts([]);
        setLists([]);
      } finally {
        if (!canceled) setLoading(false);
      }
    }
    void run();
    return () => {
      canceled = true;
    };
  }, [accessToken, authFetch, id]);

  async function toggleFollow() {
    if (!summary) return;
    if (!accessToken) {
      router.push('/login');
      return;
    }
    if (savingFollow) return;
    setSavingFollow(true);
    setError(null);
    try {
      const res = await authFetch(`/api/profile/${summary.user.id}/follow`, {
        method: summary.followedByMe ? 'DELETE' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSummary({ ...summary, followedByMe: !summary.followedByMe });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to follow');
    } finally {
      setSavingFollow(false);
    }
  }

  async function doLogout() {
    await logout();
    router.replace('/login');
  }

  const animeCounts = summary?.listCounts?.ANIME ?? {
    IN_PROGRESS: 0,
    PLANNED: 0,
    COMPLETED: 0,
    DROPPED: 0,
  };
  const mangaCounts = summary?.listCounts?.MANGA ?? {
    IN_PROGRESS: 0,
    PLANNED: 0,
    COMPLETED: 0,
    DROPPED: 0,
  };

  return (
    <Screen footer={<BottomNav active="profile" />}>
      <View style={{ gap: 16 }}>
        <AppHeader
          title={title}
          subtitle={summary ? `@${summary.user.username}` : null}
          right={
            isMe ? (
              <Pressable
                onPress={() => void doLogout()}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.12)',
                }}
              >
                <Text style={{ fontWeight: '900' }}>Log out</Text>
              </Pressable>
            ) : null
          }
        />

        {loading ? <ActivityIndicator /> : null}
        {error ? <Callout kind="error" text={error} /> : null}

        {!loading && !summary ? (
          <EmptyState
            title="Profile not found"
            description="This user may not exist yet."
            action={
              <Pressable onPress={() => router.push('/')}>
                <Text style={{ fontWeight: '900', opacity: 0.9 }}>Go home</Text>
              </Pressable>
            }
          />
        ) : null}

        {summary ? (
          <>
            <Card>
              <View style={{ gap: 10 }}>
                <View
                  style={{
                    height: 74,
                    borderRadius: 12,
                    backgroundColor: 'rgba(255,255,255,0.06)',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.10)',
                  }}
                />

                <View
                  style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-end', marginTop: -30 }}
                >
                  <View
                    style={{
                      width: 62,
                      height: 62,
                      borderRadius: 18,
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      borderWidth: 2,
                      borderColor: summary.user.accentColor ?? 'rgba(255,255,255,0.14)',
                      overflow: 'hidden',
                    }}
                  >
                    {summary.user.avatarUrl ? (
                      <Image
                        source={{ uri: `${apiBaseUrl}${summary.user.avatarUrl}` }}
                        style={{ width: 62, height: 62 }}
                      />
                    ) : null}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        gap: 8,
                        alignItems: 'center',
                        flexWrap: 'wrap',
                      }}
                    >
                      <Text style={{ fontSize: 18, fontWeight: '900' }}>
                        {summary.user.displayName ?? summary.user.username}
                      </Text>
                      {isMe ? <Pill text="You" /> : null}
                    </View>
                    {summary.user.bio ? (
                      <Text style={{ opacity: 0.8 }}>{summary.user.bio}</Text>
                    ) : null}
                  </View>
                </View>

                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontWeight: '900' }}>{summary.stats.posts}</Text>
                    <Text style={{ opacity: 0.7 }}>Posts</Text>
                  </View>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontWeight: '900' }}>{summary.stats.followers}</Text>
                    <Text style={{ opacity: 0.7 }}>Followers</Text>
                  </View>
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontWeight: '900' }}>{summary.stats.following}</Text>
                    <Text style={{ opacity: 0.7 }}>Following</Text>
                  </View>
                </View>

                {showFollow ? (
                  <PrimaryButton
                    label={summary.followedByMe ? 'Unfollow' : 'Follow'}
                    onPress={() => void toggleFollow()}
                    loading={savingFollow}
                  />
                ) : null}

                {!user ? (
                  <Text style={{ opacity: 0.75 }}>
                    <Link href="/login">Log in</Link> to follow and interact.
                  </Text>
                ) : null}
              </View>
            </Card>

            <Card>
              <SectionHeader title="Tracking" />
              <View style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Pill text={`Anime · Watching ${animeCounts.IN_PROGRESS}`} />
                  <Pill text={`Plan ${animeCounts.PLANNED}`} />
                  <Pill text={`Completed ${animeCounts.COMPLETED}`} />
                  <Pill text={`Dropped ${animeCounts.DROPPED}`} />
                </View>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Pill text={`Manga · Reading ${mangaCounts.IN_PROGRESS}`} />
                  <Pill text={`Plan ${mangaCounts.PLANNED}`} />
                  <Pill text={`Completed ${mangaCounts.COMPLETED}`} />
                  <Pill text={`Dropped ${mangaCounts.DROPPED}`} />
                </View>
              </View>
            </Card>

            <Card>
              <SectionHeader title="Taste picks" />
              <View style={{ gap: 10 }}>
                {(summary.onboardingPicksPreview ?? []).map((m) => (
                  <Link key={m.id} href={mediaHref(m)}>
                    <View
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        backgroundColor: 'rgba(0,0,0,0.18)',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.10)',
                        gap: 4,
                      }}
                    >
                      <Text style={{ fontWeight: '900' }}>{m.titleEnglish ?? m.titleRomaji}</Text>
                      <Text style={{ opacity: 0.75 }}>
                        {m.type === 'MANGA' ? 'Manga' : 'Anime'}
                      </Text>
                    </View>
                  </Link>
                ))}
                {(summary.onboardingPicksPreview ?? []).length === 0 ? (
                  <Text style={{ opacity: 0.75 }}>
                    {isMe ? (
                      <>
                        No picks yet. <Link href="/onboarding">Run onboarding</Link> to set up your
                        taste.
                      </>
                    ) : (
                      'No picks yet.'
                    )}
                  </Text>
                ) : null}
              </View>
            </Card>

            <Card>
              <SectionHeader title="Taste highlights" />
              <View style={{ gap: 10 }}>
                {(summary.highlightedMedia ?? []).map((e) => (
                  <Link key={e.media.id} href={mediaHref(e.media)}>
                    <View
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        backgroundColor: 'rgba(0,0,0,0.18)',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.10)',
                        gap: 4,
                      }}
                    >
                      <Text style={{ fontWeight: '900' }}>
                        {e.media.titleEnglish ?? e.media.titleRomaji}
                      </Text>
                      <Text style={{ opacity: 0.75 }}>
                        {e.media.type === 'MANGA' ? 'Manga' : 'Anime'}
                        {e.score != null ? ` · Score ${e.score}` : ''}
                      </Text>
                    </View>
                  </Link>
                ))}
                {(summary.highlightedMedia ?? []).length === 0 ? (
                  <Text style={{ opacity: 0.7 }}>No highlights yet.</Text>
                ) : null}
              </View>
            </Card>

            {summary.fandom ? (
              <Card>
                <SectionHeader title="Fandom signals" />
                <View style={{ gap: 12 }}>
                  <View style={{ gap: 8 }}>
                    <Text style={{ opacity: 0.75, fontWeight: '800' }}>
                      Top titles posted about
                    </Text>
                    {(summary.fandom.topMediaPostedAbout ?? []).map((x) => (
                      <Link key={x.media.id} href={mediaHref(x.media)}>
                        <View
                          style={{
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: 'rgba(0,0,0,0.18)',
                            borderWidth: 1,
                            borderColor: 'rgba(255,255,255,0.10)',
                            gap: 4,
                          }}
                        >
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              gap: 10,
                            }}
                          >
                            <Text style={{ fontWeight: '900' }}>
                              {x.media.titleEnglish ?? x.media.titleRomaji}
                            </Text>
                            <Text style={{ opacity: 0.75 }}>{x.postCount} posts</Text>
                          </View>
                          <Text style={{ opacity: 0.7 }}>
                            {x.media.type === 'MANGA' ? 'Manga' : 'Anime'}
                          </Text>
                        </View>
                      </Link>
                    ))}
                    {(summary.fandom.topMediaPostedAbout ?? []).length === 0 ? (
                      <Text style={{ opacity: 0.7 }}>No top titles yet.</Text>
                    ) : null}
                  </View>

                  <View style={{ gap: 8 }}>
                    <Text style={{ opacity: 0.75, fontWeight: '800' }}>
                      Top characters posted about
                    </Text>
                    {(summary.fandom.topCharactersPostedAbout ?? []).map((x) => (
                      <Link
                        key={x.character.id}
                        href={{ pathname: '/characters/[id]', params: { id: x.character.id } }}
                      >
                        <View
                          style={{
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: 'rgba(0,0,0,0.18)',
                            borderWidth: 1,
                            borderColor: 'rgba(255,255,255,0.10)',
                            gap: 4,
                          }}
                        >
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              gap: 10,
                            }}
                          >
                            <Text style={{ fontWeight: '900' }}>{x.character.name}</Text>
                            <Text style={{ opacity: 0.75 }}>{x.postCount} posts</Text>
                          </View>
                          <Text style={{ opacity: 0.7 }}>
                            {x.character.media.titleEnglish ?? x.character.media.titleRomaji}
                          </Text>
                        </View>
                      </Link>
                    ))}
                    {(summary.fandom.topCharactersPostedAbout ?? []).length === 0 ? (
                      <Text style={{ opacity: 0.7 }}>No top characters yet.</Text>
                    ) : null}
                  </View>
                </View>
              </Card>
            ) : null}

            <Card>
              <SectionHeader
                title={`Custom lists (${summary.customListsCount})`}
                right={
                  isMe ? (
                    <Link href="/search">
                      <Text style={{ opacity: 0.85, fontWeight: '800' }}>Find titles</Text>
                    </Link>
                  ) : null
                }
              />
              <View style={{ gap: 10 }}>
                {lists.map((l) => (
                  <Link key={l.id} href={{ pathname: '/lists/[id]', params: { id: l.id } }}>
                    <View
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        backgroundColor: 'rgba(0,0,0,0.18)',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.10)',
                        gap: 4,
                      }}
                    >
                      <Text style={{ fontWeight: '900' }}>{l.name}</Text>
                      {l.description ? (
                        <Text style={{ opacity: 0.75 }}>{l.description}</Text>
                      ) : null}
                      <Text style={{ opacity: 0.7, marginTop: 6 }}>{l.itemCount} items</Text>
                    </View>
                  </Link>
                ))}
                {lists.length === 0 ? (
                  <Text style={{ opacity: 0.7 }}>No public lists yet.</Text>
                ) : null}
              </View>
            </Card>

            <View style={{ gap: 10 }}>
              <SectionHeader title="Recent posts" />
              {posts.map((p) => (
                <Link key={p.id} href={{ pathname: '/post/[id]', params: { id: p.id } }}>
                  <Card>
                    {p.media ? (
                      <Text style={{ opacity: 0.75 }}>
                        {p.media.type === 'MANGA' ? 'Manga' : 'Anime'}:{' '}
                        {p.media.titleEnglish ?? p.media.titleRomaji}
                      </Text>
                    ) : null}
                    <Text style={{ marginTop: 6, lineHeight: 20 }}>
                      {p.content ? p.content : p.imageUrl ? 'Image post' : ''}
                    </Text>
                    {p.imageUrl ? (
                      <Image
                        source={{ uri: `${apiBaseUrl}${p.imageUrl}` }}
                        style={{
                          width: '100%',
                          height: 220,
                          borderRadius: 12,
                          marginTop: 10,
                          borderWidth: 1,
                          borderColor: 'rgba(255,255,255,0.10)',
                          backgroundColor: 'rgba(255,255,255,0.03)',
                        }}
                        resizeMode="cover"
                      />
                    ) : null}
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                      <Pill text={`${p.likeCount} likes`} />
                      <Pill text={`${p.commentCount} comments`} />
                    </View>
                  </Card>
                </Link>
              ))}
              {posts.length === 0 ? <Text style={{ opacity: 0.7 }}>No posts yet.</Text> : null}
            </View>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
