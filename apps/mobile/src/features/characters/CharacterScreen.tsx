import { useAuth } from '@/auth/AuthProvider';
import { BottomNav } from '@/components/BottomNav';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/ui/AppHeader';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { AppText as Text } from '@/components/ui/AppText';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

type MediaPreview = {
  id: string;
  type: 'ANIME' | 'MANGA';
  slug: string;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImageUrl: string | null;
};

type CharacterDetail = {
  id: string;
  slug: string;
  name: string;
  nameNative: string | null;
  description: string | null;
  imageUrl: string | null;
  media: MediaPreview;
};

type PostCategory = 'DISCUSSION' | 'FANART' | 'COSPLAY' | 'MEME' | 'EDIT' | 'GENERAL';

type PostItem = {
  id: string;
  content: string;
  imageUrl: string | null;
  category: PostCategory;
  createdAt: string;
  author: { id: string; username: string; displayName: string | null };
  media: MediaPreview;
  character: { id: string; slug: string; name: string; imageUrl: string | null } | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

export function CharacterScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { accessToken, authFetch } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [character, setCharacter] = useState<CharacterDetail | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [sort, setSort] = useState<'recent' | 'top'>('recent');
  const [category, setCategory] = useState<'ALL' | PostCategory>('ALL');

  const postsPath = useMemo(() => {
    if (!id) return null;
    const qs = new URLSearchParams();
    qs.set('limit', '30');
    qs.set('sort', sort);
    if (category !== 'ALL') qs.set('category', category);
    return `/api/characters/${id}/posts?${qs.toString()}`;
  }, [category, id, sort]);

  useEffect(() => {
    let canceled = false;
    async function run() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const [cRes, pRes] = await Promise.all([
          authFetch(`/api/characters/${id}`, { cache: 'no-store' }),
          postsPath ? authFetch(postsPath, { cache: 'no-store' }) : Promise.resolve(null as any),
        ]);

        if (!cRes.ok) throw new Error(`HTTP ${cRes.status}`);
        const cJson = (await cRes.json()) as { item?: CharacterDetail };
        const pJson = pRes && pRes.ok ? ((await pRes.json()) as { items?: PostItem[] }) : null;

        if (canceled) return;
        setCharacter((cJson.item as CharacterDetail) ?? null);
        setPosts((pJson?.items ?? []) as PostItem[]);
      } catch (e) {
        if (canceled) return;
        setError(e instanceof Error ? e.message : 'Failed to load character');
        setCharacter(null);
        setPosts([]);
      } finally {
        if (!canceled) setLoading(false);
      }
    }
    void run();
    return () => {
      canceled = true;
    };
  }, [accessToken, authFetch, id, postsPath]);

  const mediaHref =
    character?.media.type === 'MANGA'
      ? ({ pathname: '/manga/[id]', params: { id: character.media.id } } as const)
      : ({ pathname: '/anime/[id]', params: { id: character?.media.id } } as const);

  return (
    <Screen footer={<BottomNav />}>
      <View style={{ gap: 16 }}>
        <AppHeader
          title={character ? character.name : 'Character'}
          subtitle={
            character ? (character.media.titleEnglish ?? character.media.titleRomaji) : null
          }
          right={
            character ? (
              <Link href={mediaHref}>
                <Text style={{ opacity: 0.85, fontWeight: '800' }}>Media</Text>
              </Link>
            ) : null
          }
        />

        {loading ? <ActivityIndicator /> : null}
        {error ? <Callout kind="error" text={error} /> : null}

        {!loading && character ? (
          <>
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: '900' }}>{character.name}</Text>
                  {character.nameNative ? (
                    <Text style={{ opacity: 0.7, marginTop: 2 }}>{character.nameNative}</Text>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => router.push(mediaHref as any)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    borderRadius: 14,
                    backgroundColor: 'rgba(255,255,255,0.10)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontWeight: '900' }}>View media</Text>
                </Pressable>
              </View>

              {character.description ? (
                <Text style={{ marginTop: 10, opacity: 0.85, lineHeight: 20 }}>
                  {character.description}
                </Text>
              ) : (
                <Text style={{ marginTop: 10, opacity: 0.7 }}>
                  No description yet. Importing from AniList can populate this later.
                </Text>
              )}
            </Card>

            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                <Text style={{ fontWeight: '900' }}>Posts</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable onPress={() => setSort('recent')}>
                    <Pill text="Recent" active={sort === 'recent'} />
                  </Pressable>
                  <Pressable onPress={() => setSort('top')}>
                    <Pill text="Top" active={sort === 'top'} />
                  </Pressable>
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                {(
                  ['ALL', 'GENERAL', 'DISCUSSION', 'FANART', 'COSPLAY', 'MEME', 'EDIT'] as const
                ).map((v) => (
                  <Pressable key={v} onPress={() => setCategory(v as any)}>
                    <Pill text={v === 'ALL' ? 'All' : v} active={category === (v as any)} />
                  </Pressable>
                ))}
              </View>
            </Card>

            <View style={{ gap: 10 }}>
              {posts.map((p) => (
                <Card key={p.id}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Link href={{ pathname: '/profile/[id]', params: { id: p.author.id } }}>
                      <Text style={{ fontWeight: '900' }}>@{p.author.username}</Text>
                    </Link>
                    <Link href={{ pathname: '/post/[id]', params: { id: p.id } }}>
                      <Text style={{ opacity: 0.7 }}>{new Date(p.createdAt).toLocaleString()}</Text>
                    </Link>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                    <Pill text={p.media.type === 'MANGA' ? 'Manga' : 'Anime'} />
                    <Pill text={p.category} />
                  </View>

                  <Link href={{ pathname: '/post/[id]', params: { id: p.id } }}>
                    <Text style={{ marginTop: 8, lineHeight: 20 }}>
                      {p.content ? p.content : p.imageUrl ? 'Image post' : ''}
                    </Text>
                  </Link>

                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                    <Pill text={`${p.likeCount} likes`} />
                    <Pill text={`${p.commentCount} comments`} />
                  </View>
                </Card>
              ))}
              {!loading && posts.length === 0 ? (
                <Card>
                  <Text style={{ opacity: 0.75 }}>
                    No posts for this character yet. Post about the parent media and optionally
                    attach this character.
                  </Text>
                </Card>
              ) : null}
            </View>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
