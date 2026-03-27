import { useAuth } from '@/auth/AuthProvider';
import { BottomNav } from '@/components/BottomNav';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/ui/AppHeader';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { AppText as Text } from '@/components/ui/AppText';
import { Link, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, TextInput, View } from 'react-native';

type Media = {
  id: string;
  type: 'ANIME' | 'MANGA';
  slug: string;
  titleRomaji: string;
  titleEnglish: string | null;
  averageScore: number | null;
  seasonLabel?: string | null;
  community?: { postCount?: number; listEntryCount?: number } | null;
};

type FeedItem = {
  id: string;
  content: string;
  imageUrl: string | null;
  category: 'DISCUSSION' | 'FANART' | 'COSPLAY' | 'MEME' | 'EDIT' | 'GENERAL';
  createdAt: string;
  likedByMe: boolean;
  likeCount: number;
  commentCount: number;
  author: { id: string; username: string; displayName: string | null };
  media: {
    id: string;
    type: 'ANIME' | 'MANGA';
    slug: string;
    titleRomaji: string;
    titleEnglish: string | null;
  } | null;
  character: { id: string; slug: string; name: string; imageUrl: string | null } | null;
};

type DevStatus = {
  hasSeedData: boolean;
};

export default function Home() {
  const router = useRouter();
  const { apiBaseUrl, accessToken, user, authFetch } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [devStatus, setDevStatus] = useState<DevStatus | null>(null);
  const [trendingAnime, setTrendingAnime] = useState<Media[]>([]);
  const [popularAnime, setPopularAnime] = useState<Media[]>([]);
  const [recentlyAddedAnime, setRecentlyAddedAnime] = useState<Media[]>([]);
  const [trendingManga, setTrendingManga] = useState<Media[]>([]);
  const [popularManga, setPopularManga] = useState<Media[]>([]);
  const [recentlyAddedManga, setRecentlyAddedManga] = useState<Media[]>([]);
  const [currentSeason, setCurrentSeason] = useState<{
    season: string;
    year: number;
    items: Media[];
  } | null>(null);

  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [sort, setSort] = useState<'latest' | 'top'>('latest');

  const [newPost, setNewPost] = useState('');
  const [posting, setPosting] = useState(false);
  const [image, setImage] = useState<{ uri: string; name: string; type: string } | null>(null);

  const [attachedMedia, setAttachedMedia] = useState<Media | null>(null);
  const [postCategory, setPostCategory] = useState<
    'DISCUSSION' | 'FANART' | 'COSPLAY' | 'MEME' | 'EDIT' | 'GENERAL'
  >('GENERAL');
  const [characters, setCharacters] = useState<
    Array<{
      id: string;
      slug: string;
      name: string;
      nameNative: string | null;
      imageUrl: string | null;
    }>
  >([]);
  const [characterId, setCharacterId] = useState<string>('');
  const [characterQuery, setCharacterQuery] = useState('');
  const [characterLoading, setCharacterLoading] = useState(false);
  const [attachQuery, setAttachQuery] = useState('');
  const [attachType, setAttachType] = useState<'ALL' | 'ANIME' | 'MANGA'>('ALL');
  const [attachSearching, setAttachSearching] = useState(false);
  const [attachResults, setAttachResults] = useState<Media[]>([]);
  const attachTimerRef = useRef<number | null>(null);

  const feedPath = useMemo(() => `/api/feed?limit=20&sort=${encodeURIComponent(sort)}`, [sort]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [
        statusRes,
        trendingAnimeRes,
        popularAnimeRes,
        recentAnimeRes,
        seasonRes,
        trendingMangaRes,
        popularMangaRes,
        recentMangaRes,
        feedRes,
      ] = await Promise.all([
        fetch(`${apiBaseUrl}/api/dev/status`, { cache: 'no-store' }).then((r) =>
          r.ok ? r.json() : null,
        ),
        fetch(`${apiBaseUrl}/api/media/trending?type=ANIME&limit=6`, { cache: 'no-store' }).then(
          (r) => (r.ok ? r.json() : null),
        ),
        fetch(`${apiBaseUrl}/api/media/popular?type=ANIME&limit=6`, { cache: 'no-store' }).then(
          (r) => (r.ok ? r.json() : null),
        ),
        fetch(`${apiBaseUrl}/api/media/recently-added?type=ANIME&limit=6`, {
          cache: 'no-store',
        }).then((r) => (r.ok ? r.json() : null)),
        fetch(`${apiBaseUrl}/api/media/seasons/current?limit=6`, { cache: 'no-store' }).then((r) =>
          r.ok ? r.json() : null,
        ),
        fetch(`${apiBaseUrl}/api/media/trending?type=MANGA&limit=6`, { cache: 'no-store' }).then(
          (r) => (r.ok ? r.json() : null),
        ),
        fetch(`${apiBaseUrl}/api/media/popular?type=MANGA&limit=6`, { cache: 'no-store' }).then(
          (r) => (r.ok ? r.json() : null),
        ),
        fetch(`${apiBaseUrl}/api/media/recently-added?type=MANGA&limit=6`, {
          cache: 'no-store',
        }).then((r) => (r.ok ? r.json() : null)),
        authFetch(feedPath, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      ]);

      setDevStatus(
        statusRes ? ({ hasSeedData: Boolean(statusRes.hasSeedData) } as DevStatus) : null,
      );
      setTrendingAnime((trendingAnimeRes?.items as Media[] | undefined) ?? []);
      setPopularAnime((popularAnimeRes?.items as Media[] | undefined) ?? []);
      setRecentlyAddedAnime((recentAnimeRes?.items as Media[] | undefined) ?? []);
      setCurrentSeason(
        seasonRes
          ? ({
              season: seasonRes.season as string,
              year: seasonRes.year as number,
              items: (seasonRes.items as Media[]) ?? [],
            } as any)
          : null,
      );
      setTrendingManga((trendingMangaRes?.items as Media[] | undefined) ?? []);
      setPopularManga((popularMangaRes?.items as Media[] | undefined) ?? []);
      setRecentlyAddedManga((recentMangaRes?.items as Media[] | undefined) ?? []);
      setFeed((feedRes?.items as FeedItem[] | undefined) ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
      setDevStatus(null);
      setTrendingAnime([]);
      setPopularAnime([]);
      setRecentlyAddedAnime([]);
      setCurrentSeason(null);
      setTrendingManga([]);
      setPopularManga([]);
      setRecentlyAddedManga([]);
      setFeed([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user && !user.onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [router, user]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBaseUrl, accessToken, feedPath]);

  useEffect(() => {
    if (attachTimerRef.current) clearTimeout(attachTimerRef.current);
    const q = attachQuery.trim();
    if (!q) {
      setAttachResults([]);
      setAttachSearching(false);
      return;
    }
    setAttachSearching(true);
    attachTimerRef.current = setTimeout(async () => {
      try {
        const typeParam = attachType === 'ALL' ? '' : `&type=${encodeURIComponent(attachType)}`;
        const res = await fetch(
          `${apiBaseUrl}/api/media/search?q=${encodeURIComponent(q)}&limit=6${typeParam}`,
          { cache: 'no-store' },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { items: Media[] };
        setAttachResults(json.items ?? []);
      } catch {
        setAttachResults([]);
      } finally {
        setAttachSearching(false);
      }
    }, 250) as unknown as number;

    return () => {
      if (attachTimerRef.current) clearTimeout(attachTimerRef.current);
    };
  }, [attachQuery, attachType, apiBaseUrl]);

  useEffect(() => {
    let canceled = false;
    async function run() {
      if (!attachedMedia?.id) {
        setCharacters([]);
        setCharacterId('');
        setCharacterQuery('');
        return;
      }
      setCharacterLoading(true);
      try {
        const res = await fetch(`${apiBaseUrl}/api/media/${attachedMedia.id}/characters?limit=50`, {
          cache: 'no-store',
        });
        const json = res.ok ? ((await res.json()) as { items?: any[] }) : null;
        const items =
          (json?.items ?? []).map((c) => ({
            id: String(c.id),
            slug: String(c.slug),
            name: String(c.name),
            nameNative: c.nameNative ? String(c.nameNative) : null,
            imageUrl: c.imageUrl ? String(c.imageUrl) : null,
          })) ?? [];
        if (canceled) return;
        setCharacters(items);
        setCharacterId((prev) => (items.some((c) => c.id === prev) ? prev : ''));
      } catch {
        if (canceled) return;
        setCharacters([]);
        setCharacterId('');
      } finally {
        if (!canceled) setCharacterLoading(false);
      }
    }
    void run();
    return () => {
      canceled = true;
    };
  }, [apiBaseUrl, attachedMedia?.id]);

  async function submitPost() {
    if (!accessToken) {
      router.push('/login');
      return;
    }
    if (!attachedMedia?.id) {
      setError('Select an anime or manga to post about.');
      return;
    }
    const content = newPost.trim();
    if (!content && !image) return;
    setPosting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = image
        ? await (async () => {
            const form = new FormData();
            form.append('image', { uri: image.uri, name: image.name, type: image.type } as any);
            if (content) form.append('content', content);
            form.append('mediaId', attachedMedia.id);
            form.append('category', postCategory);
            if (characterId) form.append('characterId', characterId);
            return authFetch(`/api/posts/media`, { method: 'POST', body: form as any });
          })()
        : await authFetch(`/api/posts`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              content,
              mediaId: attachedMedia.id,
              category: postCategory,
              characterId: characterId || undefined,
            }),
          });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setNewPost('');
      setImage(null);
      setAttachedMedia(null);
      setAttachQuery('');
      setAttachResults([]);
      setCharacters([]);
      setCharacterId('');
      setCharacterQuery('');
      setSuccess('Posted.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to post');
    } finally {
      setPosting(false);
    }
  }

  async function pickImage() {
    if (!accessToken) {
      router.push('/login');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError('Photo permission is required to attach an image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (result.canceled) return;
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    const guessedType = asset.mimeType ?? 'image/jpeg';
    const guessedName = asset.fileName ?? `upload.${guessedType.includes('png') ? 'png' : 'jpg'}`;
    setImage({ uri: asset.uri, name: guessedName, type: guessedType });
  }

  async function toggleLike(item: FeedItem) {
    if (!accessToken) {
      router.push('/login');
      return;
    }
    setError(null);
    try {
      const res = await authFetch(`/api/posts/${item.id}/like`, {
        method: item.likedByMe ? 'DELETE' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to like');
    }
  }

  return (
    <Screen footer={<BottomNav active="home" />}>
      <View style={{ gap: 16 }}>
        <AppHeader
          title="anime-social"
          subtitle={user ? `Logged in as @${user.username}` : 'Log in to post and interact.'}
          right={
            user ? (
              <Link href={{ pathname: '/profile/[id]', params: { id: user.id } }}>
                <Text style={{ opacity: 0.9, fontWeight: '800' }}>Profile</Text>
              </Link>
            ) : (
              <Link href="/login">
                <Text style={{ opacity: 0.9, fontWeight: '800' }}>Log in</Text>
              </Link>
            )
          }
          showBack={false}
        />

        {loading ? <ActivityIndicator /> : null}
        {error ? <Callout kind="error" text={error} /> : null}
        {success ? <Callout kind="success" text={success} /> : null}

        {devStatus && !devStatus.hasSeedData ? (
          <Callout kind="info" text='Demo data not seeded. Run "POST /api/dev/seed" and refresh.' />
        ) : null}

        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
            <Text style={{ fontWeight: '800' }}>Create post</Text>
            <Text style={{ opacity: 0.7, fontFamily: 'monospace' }}>
              {user ? `@${user.username}` : 'login required'}
            </Text>
          </View>

          <TextInput
            value={newPost}
            onChangeText={setNewPost}
            placeholder="Share a reaction..."
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={{
              padding: 12,
              borderRadius: 12,
              backgroundColor: 'rgba(0,0,0,0.25)',
              color: 'white',
              minHeight: 92,
              textAlignVertical: 'top',
            }}
            multiline
          />

          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              <Text style={{ fontWeight: '800' }}>Attach image (optional)</Text>
              {image ? (
                <Pressable
                  onPress={() => setImage(null)}
                  style={{ paddingHorizontal: 10, paddingVertical: 6 }}
                >
                  <Text style={{ opacity: 0.75 }}>Remove</Text>
                </Pressable>
              ) : null}
            </View>

            {image ? (
              <Image
                source={{ uri: image.uri }}
                style={{ width: '100%', height: 220, borderRadius: 14 }}
                resizeMode="cover"
              />
            ) : (
              <PrimaryButton label="Pick an image" onPress={() => void pickImage()} />
            )}
          </View>

          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              <Text style={{ fontWeight: '800' }}>Attach anime/manga (required)</Text>
              {attachedMedia ? (
                <Pressable
                  onPress={() => setAttachedMedia(null)}
                  style={{ paddingHorizontal: 10, paddingVertical: 6 }}
                >
                  <Text style={{ opacity: 0.75 }}>Clear</Text>
                </Pressable>
              ) : null}
            </View>

            {attachedMedia ? (
              <Link
                href={{
                  pathname: attachedMedia.type === 'MANGA' ? '/manga/[id]' : '/anime/[id]',
                  params: { id: attachedMedia.id },
                }}
              >
                <Text style={{ opacity: 0.85 }}>
                  {attachedMedia.titleEnglish ?? attachedMedia.titleRomaji}
                </Text>
              </Link>
            ) : (
              <>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Pressable onPress={() => setAttachType('ALL')}>
                    <Pill text="All" active={attachType === 'ALL'} />
                  </Pressable>
                  <Pressable onPress={() => setAttachType('ANIME')}>
                    <Pill text="Anime" active={attachType === 'ANIME'} />
                  </Pressable>
                  <Pressable onPress={() => setAttachType('MANGA')}>
                    <Pill text="Manga" active={attachType === 'MANGA'} />
                  </Pressable>
                </View>
                <TextInput
                  value={attachQuery}
                  onChangeText={setAttachQuery}
                  placeholder="Search to attach..."
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: 'rgba(0,0,0,0.25)',
                    color: 'white',
                  }}
                />
                {attachSearching ? <Text style={{ opacity: 0.65 }}>Searching...</Text> : null}
                {attachResults.length ? (
                  <View style={{ gap: 8 }}>
                    {attachResults.map((a) => (
                      <Pressable
                        key={a.id}
                        onPress={() => {
                          setAttachedMedia(a);
                          setAttachQuery('');
                          setAttachResults([]);
                        }}
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          backgroundColor: 'rgba(0,0,0,0.25)',
                          gap: 4,
                        }}
                      >
                        <Text style={{ fontWeight: '800' }}>{a.titleEnglish ?? a.titleRomaji}</Text>
                        <Text style={{ opacity: 0.7 }}>
                          {a.type === 'MANGA' ? 'Manga' : (a.seasonLabel ?? 'Anime')}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </>
            )}
          </View>

          <View style={{ gap: 8 }}>
            <Text style={{ fontWeight: '800' }}>Category</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {(['GENERAL', 'DISCUSSION', 'FANART', 'COSPLAY', 'MEME', 'EDIT'] as const).map(
                (v) => (
                  <Pressable key={v} onPress={() => setPostCategory(v)}>
                    <Pill text={v} active={postCategory === v} />
                  </Pressable>
                ),
              )}
            </View>
          </View>

          {attachedMedia ? (
            <View style={{ gap: 8 }}>
              <Text style={{ fontWeight: '800' }}>Character (optional)</Text>
              {characterLoading ? (
                <Text style={{ opacity: 0.7 }}>Loading characters...</Text>
              ) : characters.length === 0 ? (
                <Text style={{ opacity: 0.7 }}>No characters imported for this title yet.</Text>
              ) : (
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Pressable onPress={() => setCharacterId('')}>
                    <Pill text="No character" active={!characterId} />
                  </Pressable>
                  {characters.slice(0, 10).map((c) => (
                    <Pressable key={c.id} onPress={() => setCharacterId(c.id)}>
                      <Pill text={c.name} active={characterId === c.id} />
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          ) : null}

          <PrimaryButton
            label="Post"
            onPress={() => void submitPost()}
            loading={posting}
            disabled={!attachedMedia || (!newPost.trim() && !image)}
          />
        </Card>

        <Card>
          <Text style={{ fontWeight: '800' }}>Feed sort</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={() => setSort('latest')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 12,
                backgroundColor:
                  sort === 'latest' ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.08)',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontWeight: '800' }}>Latest</Text>
            </Pressable>
            <Pressable
              onPress={() => setSort('top')}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 12,
                backgroundColor:
                  sort === 'top' ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.08)',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontWeight: '800' }}>Top</Text>
            </Pressable>
          </View>
        </Card>

        <DiscoverySection title="Anime · Trending" items={trendingAnime} empty="No anime yet." />
        <DiscoverySection
          title="Anime · Popular (local)"
          items={popularAnime}
          empty="No local popularity yet."
          showCommunity
        />
        <DiscoverySection
          title="Anime · Recently added"
          items={recentlyAddedAnime}
          empty="No anime yet."
        />
        {currentSeason ? (
          <DiscoverySection
            title={`Current season (${currentSeason.season} ${currentSeason.year})`}
            items={currentSeason.items}
            empty="No season-tagged anime yet."
          />
        ) : null}

        <DiscoverySection title="Manga · Trending" items={trendingManga} empty="No manga yet." />
        <DiscoverySection
          title="Manga · Popular (local)"
          items={popularManga}
          empty="No local popularity yet."
          showCommunity
        />
        <DiscoverySection
          title="Manga · Recently added"
          items={recentlyAddedManga}
          empty="No manga yet."
        />

        <View style={{ gap: 10 }}>
          <Text style={{ fontSize: 18, fontWeight: '800' }}>Recent posts</Text>
          {feed.map((p) => (
            <Card key={p.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Link href={{ pathname: '/profile/[id]', params: { id: p.author.id } }}>
                  <Text style={{ fontWeight: '800' }}>@{p.author.username}</Text>
                </Link>
                <Link href={{ pathname: '/post/[id]', params: { id: p.id } }}>
                  <Text style={{ opacity: 0.7 }}>{new Date(p.createdAt).toLocaleString()}</Text>
                </Link>
              </View>

              {p.media ? (
                <Link
                  href={{
                    pathname: p.media.type === 'MANGA' ? '/manga/[id]' : '/anime/[id]',
                    params: { id: p.media.id },
                  }}
                >
                  <Text style={{ opacity: 0.75 }}>
                    {p.media.type === 'MANGA' ? 'Manga' : 'Anime'}:{' '}
                    {p.media.titleEnglish ?? p.media.titleRomaji}
                  </Text>
                </Link>
              ) : null}

              {p.imageUrl ? (
                <Link href={{ pathname: '/post/[id]', params: { id: p.id } }}>
                  <Image
                    source={{ uri: `${apiBaseUrl}${p.imageUrl}` }}
                    style={{ width: '100%', height: 220, borderRadius: 14 }}
                    resizeMode="cover"
                  />
                </Link>
              ) : null}

              <Link href={{ pathname: '/post/[id]', params: { id: p.id } }}>
                <Text style={{ fontSize: 15, lineHeight: 20 }}>
                  {p.content ? p.content : p.imageUrl ? 'Image post' : ''}
                </Text>
              </Link>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Pill text={`${p.likeCount} likes`} />
                  <Pill text={`${p.commentCount} comments`} />
                  <Pill text={p.category} />
                  {p.character ? (
                    <Link href={{ pathname: '/characters/[id]', params: { id: p.character.id } }}>
                      <Pill text={p.character.name} />
                    </Link>
                  ) : null}
                  {p.media ? (
                    <Pill text={p.media.type === 'MANGA' ? 'Manga post' : 'Anime post'} />
                  ) : null}
                </View>
                <Pressable
                  onPress={() => void toggleLike(p)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 12,
                    backgroundColor: p.likedByMe
                      ? 'rgba(255,255,255,0.14)'
                      : 'rgba(255,255,255,0.08)',
                  }}
                >
                  <Text style={{ fontWeight: '800' }}>{p.likedByMe ? 'Unlike' : 'Like'}</Text>
                </Pressable>
              </View>
            </Card>
          ))}

          {!loading && feed.length === 0 ? (
            <Text style={{ opacity: 0.75 }}>No posts yet. Seed demo data and refresh.</Text>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

function DiscoverySection({
  title,
  items,
  empty,
  showCommunity,
}: {
  title: string;
  items: Media[];
  empty: string;
  showCommunity?: boolean;
}) {
  const router = useRouter();
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ fontSize: 18, fontWeight: '800' }}>{title}</Text>
      <View style={{ gap: 8 }}>
        {items.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => router.push(a.type === 'MANGA' ? `/manga/${a.id}` : `/anime/${a.id}`)}
            style={{
              padding: 12,
              borderRadius: 14,
              backgroundColor: 'rgba(255,255,255,0.06)',
              gap: 4,
            }}
          >
            <Text style={{ fontWeight: '800' }}>{a.titleEnglish ?? a.titleRomaji}</Text>
            <Text style={{ opacity: 0.7, fontSize: 12 }}>
              {showCommunity
                ? `${a.community?.postCount ?? 0} posts / ${a.community?.listEntryCount ?? 0} list entries`
                : (a.seasonLabel ?? a.titleRomaji)}
            </Text>
          </Pressable>
        ))}
        {items.length === 0 ? <Text style={{ opacity: 0.75 }}>{empty}</Text> : null}
      </View>
    </View>
  );
}
