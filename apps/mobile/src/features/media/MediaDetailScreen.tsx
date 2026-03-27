import { useAuth } from '@/auth/AuthProvider';
import { BottomNav } from '@/components/BottomNav';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/ui/AppHeader';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { AppText as Text } from '@/components/ui/AppText';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, TextInput, View } from 'react-native';

type MediaType = 'ANIME' | 'MANGA';

type MediaListStatus = 'IN_PROGRESS' | 'COMPLETED' | 'DROPPED' | 'PLANNED';

type MediaDetail = {
  id: string;
  type: MediaType;
  slug: string;
  titleRomaji: string;
  titleEnglish: string | null;
  synopsis: string | null;
  seasonLabel: string | null;
  details: { episodes?: number | null; chapters?: number | null; volumes?: number | null };
  status: string | null;
  averageScore: number | null;
  community?: {
    postCount: number;
    listEntryCount: number;
    completedCount: number;
    avgUserScore: number | null;
  };
  featuredCharacters?: Array<{
    id: string;
    slug: string;
    name: string;
    nameNative: string | null;
    imageUrl: string | null;
  }>;
};

type ListEntry = {
  id: string;
  status: MediaListStatus;
  progress: number | null;
  score: number | null;
  notes: string | null;
  startedAt: string | null;
  completedAt: string | null;
};

type CustomList = { id: string; name: string; isPublic: boolean };

type PostItem = {
  id: string;
  content: string;
  imageUrl: string | null;
  category: 'DISCUSSION' | 'FANART' | 'COSPLAY' | 'MEME' | 'EDIT' | 'GENERAL';
  createdAt: string;
  author: { id: string; username: string; displayName: string | null };
  media: { id: string; type: MediaType; titleRomaji: string; titleEnglish: string | null };
  character: { id: string; slug: string; name: string; imageUrl: string | null } | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

function listLabels(type: MediaType) {
  return {
    inProgress: type === 'MANGA' ? 'Reading' : 'Watching',
    planned: type === 'MANGA' ? 'Plan to read' : 'Plan to watch',
    progressPlaceholder: type === 'MANGA' ? 'Chapters' : 'Episodes',
  };
}

export function MediaDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { apiBaseUrl, accessToken, user, authFetch } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [postSuccess, setPostSuccess] = useState<string | null>(null);
  const [listSuccess, setListSuccess] = useState<string | null>(null);

  const [media, setMedia] = useState<MediaDetail | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [postSort, setPostSort] = useState<'recent' | 'top'>('recent');
  const [postFilterCategory, setPostFilterCategory] = useState<
    'ALL' | 'DISCUSSION' | 'FANART' | 'COSPLAY' | 'MEME' | 'EDIT' | 'GENERAL'
  >('ALL');

  const [entry, setEntry] = useState<ListEntry | null>(null);
  const [status, setStatus] = useState<MediaListStatus>('IN_PROGRESS');
  const [progress, setProgress] = useState<string>('');
  const [score, setScore] = useState<string>('');

  const [lists, setLists] = useState<CustomList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('');
  const [listNote, setListNote] = useState<string>('');

  const [newPost, setNewPost] = useState('');
  const [image, setImage] = useState<{ uri: string; name: string; type: string } | null>(null);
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
  const [characterLoading, setCharacterLoading] = useState(false);

  function hydrateEntry(e: ListEntry | null) {
    setEntry(e);
    if (!e) return;
    setStatus(e.status);
    setProgress(e.progress == null ? '' : String(e.progress));
    setScore(e.score == null ? '' : String(e.score));
  }

  async function reloadPosts() {
    if (!id) return;
    const qs = new URLSearchParams();
    qs.set('limit', '20');
    qs.set('sort', postSort);
    if (postFilterCategory !== 'ALL') qs.set('category', postFilterCategory);
    const res = await authFetch(`/api/media/${id}/posts?${qs.toString()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const json = (await res.json()) as { items?: PostItem[] };
    setPosts((json.items ?? []) as PostItem[]);
  }

  const canWrite = Boolean(accessToken);

  useEffect(() => {
    let canceled = false;
    async function run() {
      if (!id) return;
      setError(null);
      setPostSuccess(null);
      setListSuccess(null);
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        qs.set('limit', '20');
        qs.set('sort', postSort);
        if (postFilterCategory !== 'ALL') qs.set('category', postFilterCategory);
        const [mRes, postsRes] = await Promise.all([
          authFetch(`/api/media/${id}`, { cache: 'no-store' }),
          authFetch(`/api/media/${id}/posts?${qs.toString()}`, { cache: 'no-store' }),
        ]);

        if (!mRes.ok) throw new Error(`Media HTTP ${mRes.status}`);
        const mJson = (await mRes.json()) as { item?: MediaDetail };
        const pJson = postsRes.ok ? ((await postsRes.json()) as { items?: PostItem[] }) : null;

        if (canceled) return;
        setMedia((mJson.item as MediaDetail) ?? null);
        setPosts((pJson?.items ?? []) as PostItem[]);

        if (accessToken) {
          const le = await authFetch(`/api/media/${id}/list-entry`, { cache: 'no-store' });
          if (le.ok) {
            const json = (await le.json()) as { item: ListEntry | null };
            if (!canceled) hydrateEntry(json.item);
          } else {
            if (!canceled) hydrateEntry(null);
          }

          if (user) {
            const l = await authFetch(`/api/profile/${user.id}/custom-lists`, {
              cache: 'no-store',
            });
            if (l.ok) {
              const json = (await l.json()) as { items?: any[] };
              const items = (json.items ?? []).map((x) => ({
                id: x.id as string,
                name: x.name as string,
                isPublic: Boolean(x.isPublic),
              }));
              if (!canceled) {
                setLists(items);
                setSelectedListId(items[0]?.id ?? '');
              }
            }
          }
        } else {
          hydrateEntry(null);
          setLists([]);
          setSelectedListId('');
        }
      } catch (e) {
        if (canceled) return;
        setError(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        if (!canceled) setLoading(false);
      }
    }

    void run();
    return () => {
      canceled = true;
    };
  }, [accessToken, authFetch, id, postFilterCategory, postSort, user?.id]);

  useEffect(() => {
    let canceled = false;
    async function loadCharacters() {
      if (!id) return;
      setCharacterLoading(true);
      try {
        const res = await fetch(`${apiBaseUrl}/api/media/${id}/characters?limit=50`, {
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

    void loadCharacters();
    return () => {
      canceled = true;
    };
  }, [apiBaseUrl, id]);

  async function saveListEntry() {
    if (!id) return;
    if (!accessToken) {
      router.push('/login');
      return;
    }
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const body: { status: MediaListStatus; progress?: number; score?: number } = { status };
      if (progress.trim() !== '') body.progress = Number(progress);
      if (score.trim() !== '') body.score = Number(score);
      const method = entry ? 'PATCH' : 'POST';
      const res = await authFetch(`/api/media/${id}/list-entry`, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const next = await authFetch(`/api/media/${id}/list-entry`, { cache: 'no-store' });
      if (next.ok) {
        const json = (await next.json()) as { item: ListEntry | null };
        hydrateEntry(json.item);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  async function removeListEntry() {
    if (!id) return;
    if (!accessToken) {
      router.push('/login');
      return;
    }
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch(`/api/media/${id}/list-entry`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      hydrateEntry(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to remove');
    } finally {
      setSaving(false);
    }
  }

  async function addToCustomList() {
    if (!id) return;
    if (!accessToken) {
      router.push('/login');
      return;
    }
    if (!selectedListId) return;
    if (saving) return;
    setSaving(true);
    setError(null);
    setListSuccess(null);
    try {
      const res = await authFetch(`/api/custom-lists/${selectedListId}/items`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mediaId: id, note: listNote.trim() || undefined }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setListNote('');
      const listName = lists.find((x) => x.id === selectedListId)?.name ?? 'list';
      setListSuccess(`Added to "${listName}".`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add to list');
    } finally {
      setSaving(false);
    }
  }

  async function submitPost() {
    if (!id) return;
    if (!accessToken) {
      router.push('/login');
      return;
    }
    const content = newPost.trim();
    if (!content && !image) return;
    if (posting) return;
    setPosting(true);
    setError(null);
    setPostSuccess(null);
    try {
      const res = image
        ? await (async () => {
            const form = new FormData();
            form.append('image', { uri: image.uri, name: image.name, type: image.type } as any);
            if (content) form.append('content', content);
            form.append('mediaId', String(id));
            form.append('category', postCategory);
            if (characterId) form.append('characterId', characterId);
            return authFetch(`/api/posts/media`, { method: 'POST', body: form as any });
          })()
        : await authFetch(`/api/posts`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              content,
              mediaId: id,
              category: postCategory,
              characterId: characterId || undefined,
            }),
          });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setNewPost('');
      setImage(null);
      setPostSuccess('Posted.');
      await reloadPosts();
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

  const title = media?.titleEnglish ?? media?.titleRomaji ?? 'Media';
  const labels = listLabels(media?.type ?? 'ANIME');

  const listStatusLabel = useMemo(() => {
    if (!entry) return 'Not in list';
    if (entry.status === 'IN_PROGRESS') return labels.inProgress;
    if (entry.status === 'PLANNED') return labels.planned;
    if (entry.status === 'COMPLETED') return 'Completed';
    if (entry.status === 'DROPPED') return 'Dropped';
    return entry.status;
  }, [entry, labels.inProgress, labels.planned]);

  const statusOptions = useMemo(() => {
    return [
      { value: 'IN_PROGRESS' as const, label: labels.inProgress },
      { value: 'PLANNED' as const, label: 'Plan' },
      { value: 'COMPLETED' as const, label: 'Completed' },
      { value: 'DROPPED' as const, label: 'Dropped' },
    ];
  }, [labels.inProgress]);

  return (
    <Screen footer={<BottomNav />}>
      <View style={{ gap: 16 }}>
        <AppHeader
          title={title}
          subtitle={
            media ? (media.seasonLabel ?? (media.type === 'MANGA' ? 'Manga' : 'Anime')) : null
          }
          right={
            <Link href="/">
              <Text style={{ opacity: 0.85, fontWeight: '800' }}>Home</Text>
            </Link>
          }
        />

        {loading ? <ActivityIndicator /> : null}
        {error ? <Callout kind="error" text={error} /> : null}
        {postSuccess ? <Callout kind="success" text={postSuccess} /> : null}
        {listSuccess ? <Callout kind="success" text={listSuccess} /> : null}

        {!loading && !media ? <Text style={{ opacity: 0.75 }}>Not found.</Text> : null}

        {media ? (
          <>
            <Card>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {media.seasonLabel ? <Pill text={media.seasonLabel} /> : null}
                {media.type === 'ANIME' && typeof media.details.episodes === 'number' ? (
                  <Pill text={`${media.details.episodes} eps`} />
                ) : null}
                {media.type === 'MANGA' && typeof media.details.chapters === 'number' ? (
                  <Pill text={`${media.details.chapters} ch`} />
                ) : null}
                {media.type === 'MANGA' && typeof media.details.volumes === 'number' ? (
                  <Pill text={`${media.details.volumes} vols`} />
                ) : null}
                {media.status ? <Pill text={media.status} /> : null}
                {typeof media.averageScore === 'number' ? (
                  <Pill text={`score ${media.averageScore}`} />
                ) : null}
                {typeof media.community?.avgUserScore === 'number' ? (
                  <Pill text={`user avg ${Math.round(media.community.avgUserScore)}`} />
                ) : null}
              </View>

              {media.community ? (
                <Text style={{ opacity: 0.75 }}>
                  Community: {media.community.postCount} posts / {media.community.listEntryCount}{' '}
                  list entries / {media.community.completedCount} completed
                </Text>
              ) : null}

              {media.synopsis ? (
                <Text style={{ opacity: 0.85, marginTop: 6, lineHeight: 20 }}>
                  {media.synopsis}
                </Text>
              ) : null}
            </Card>

            {media.featuredCharacters && media.featuredCharacters.length > 0 ? (
              <Card>
                <Text style={{ fontWeight: '800' }}>Featured characters</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                  {media.featuredCharacters.slice(0, 8).map((c) => (
                    <Link key={c.id} href={{ pathname: '/characters/[id]', params: { id: c.id } }}>
                      <Pill text={c.name} />
                    </Link>
                  ))}
                </View>
                {characters.length === 0 ? (
                  <Text style={{ opacity: 0.7, marginTop: 10 }}>
                    Tip: import characters from AniList via the web import tool to enrich hubs.
                  </Text>
                ) : null}
              </Card>
            ) : null}

            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                <Text style={{ fontWeight: '800' }}>Your list</Text>
                <Pill text={listStatusLabel} />
              </View>

              {!canWrite ? (
                <Text style={{ opacity: 0.8 }}>
                  <Link href="/login">Log in</Link> to track this{' '}
                  {media.type === 'MANGA' ? 'manga' : 'anime'}.
                </Text>
              ) : (
                <>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {statusOptions.map((o) => (
                      <Pressable
                        key={o.value}
                        onPress={() => setStatus(o.value)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 14,
                          backgroundColor:
                            status === o.value
                              ? 'rgba(255,255,255,0.14)'
                              : 'rgba(255,255,255,0.08)',
                        }}
                      >
                        <Text style={{ fontWeight: '800' }}>{o.label}</Text>
                      </Pressable>
                    ))}
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TextInput
                      value={progress}
                      onChangeText={setProgress}
                      placeholder={labels.progressPlaceholder}
                      placeholderTextColor="rgba(255,255,255,0.35)"
                      keyboardType="numeric"
                      style={{
                        flex: 1,
                        padding: 12,
                        borderRadius: 12,
                        backgroundColor: 'rgba(0,0,0,0.25)',
                        color: 'white',
                      }}
                    />
                    <TextInput
                      value={score}
                      onChangeText={setScore}
                      placeholder="Score"
                      placeholderTextColor="rgba(255,255,255,0.35)"
                      keyboardType="numeric"
                      style={{
                        flex: 1,
                        padding: 12,
                        borderRadius: 12,
                        backgroundColor: 'rgba(0,0,0,0.25)',
                        color: 'white',
                      }}
                    />
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <PrimaryButton
                        label="Save"
                        onPress={() => void saveListEntry()}
                        loading={saving}
                      />
                    </View>
                    {entry ? (
                      <Pressable
                        onPress={() => void removeListEntry()}
                        disabled={saving}
                        style={{
                          paddingHorizontal: 14,
                          justifyContent: 'center',
                          borderRadius: 14,
                          backgroundColor: 'rgba(239,68,68,0.18)',
                          opacity: saving ? 0.6 : 1,
                        }}
                      >
                        <Text style={{ fontWeight: '800' }}>Remove</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </>
              )}
            </Card>

            <Card>
              <Text style={{ fontWeight: '800' }}>Add to custom list</Text>
              {!canWrite ? (
                <Text style={{ opacity: 0.8 }}>
                  <Link href="/login">Log in</Link> to manage lists.
                </Text>
              ) : lists.length === 0 ? (
                <Text style={{ opacity: 0.75 }}>
                  Create a list on your profile first, then come back here.
                </Text>
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    {lists.slice(0, 6).map((l) => (
                      <Pressable
                        key={l.id}
                        onPress={() => setSelectedListId(l.id)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 14,
                          backgroundColor:
                            selectedListId === l.id
                              ? 'rgba(255,255,255,0.14)'
                              : 'rgba(255,255,255,0.08)',
                        }}
                      >
                        <Text style={{ fontWeight: '800' }}>{l.name}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <TextInput
                    value={listNote}
                    onChangeText={setListNote}
                    placeholder="Note (optional)"
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor: 'rgba(0,0,0,0.25)',
                      color: 'white',
                    }}
                  />
                  <PrimaryButton
                    label="Add to list"
                    onPress={() => void addToCustomList()}
                    loading={saving}
                    disabled={!selectedListId}
                  />
                </>
              )}
            </Card>

            <Card>
              <Text style={{ fontWeight: '800' }}>Post about this</Text>
              {!canWrite ? (
                <Text style={{ opacity: 0.8 }}>
                  <Link href="/login">Log in</Link> to post.
                </Text>
              ) : (
                <>
                  <TextInput
                    value={newPost}
                    onChangeText={setNewPost}
                    placeholder="Share a quick reaction..."
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor: 'rgba(0,0,0,0.25)',
                      color: 'white',
                      minHeight: 80,
                      textAlignVertical: 'top',
                    }}
                    multiline
                  />

                  {image ? (
                    <View style={{ gap: 8 }}>
                      <Image
                        source={{ uri: image.uri }}
                        style={{ width: '100%', height: 220, borderRadius: 14 }}
                        resizeMode="cover"
                      />
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Pressable
                          onPress={() => setImage(null)}
                          style={{ paddingHorizontal: 10, paddingVertical: 6 }}
                        >
                          <Text style={{ opacity: 0.75 }}>Remove image</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => void pickImage()}
                          style={{ paddingHorizontal: 10, paddingVertical: 6 }}
                        >
                          <Text style={{ opacity: 0.9, fontWeight: '800' }}>Change</Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <PrimaryButton
                      label="Attach image (optional)"
                      onPress={() => void pickImage()}
                    />
                  )}

                  <View style={{ gap: 8, marginTop: 6 }}>
                    <Text style={{ fontWeight: '800' }}>Category</Text>
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                      {(
                        ['GENERAL', 'DISCUSSION', 'FANART', 'COSPLAY', 'MEME', 'EDIT'] as const
                      ).map((v) => (
                        <Pressable key={v} onPress={() => setPostCategory(v)}>
                          <Pill text={v} active={postCategory === v} />
                        </Pressable>
                      ))}
                    </View>
                  </View>

                  <View style={{ gap: 8, marginTop: 6 }}>
                    <Text style={{ fontWeight: '800' }}>Character (optional)</Text>
                    {characterLoading ? (
                      <Text style={{ opacity: 0.7 }}>Loading characters...</Text>
                    ) : characters.length === 0 ? (
                      <Text style={{ opacity: 0.7 }}>
                        No characters imported for this title yet.
                      </Text>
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

                  <PrimaryButton
                    label="Post"
                    onPress={() => void submitPost()}
                    loading={posting}
                    disabled={!newPost.trim() && !image}
                  />
                </>
              )}
            </Card>

            <View style={{ gap: 10 }}>
              <Text style={{ fontSize: 18, fontWeight: '800' }}>Community posts</Text>
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                  <Text style={{ fontWeight: '800' }}>Sort</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Pressable
                      onPress={() => setPostSort('recent')}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 14,
                        backgroundColor:
                          postSort === 'recent'
                            ? 'rgba(255,255,255,0.14)'
                            : 'rgba(255,255,255,0.08)',
                      }}
                    >
                      <Text style={{ fontWeight: '800' }}>Recent</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setPostSort('top')}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 14,
                        backgroundColor:
                          postSort === 'top' ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.08)',
                      }}
                    >
                      <Text style={{ fontWeight: '800' }}>Top</Text>
                    </Pressable>
                  </View>
                </View>

                <Text style={{ fontWeight: '800', marginTop: 10 }}>Category</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                  {(
                    ['ALL', 'GENERAL', 'DISCUSSION', 'FANART', 'COSPLAY', 'MEME', 'EDIT'] as const
                  ).map((v) => (
                    <Pressable key={v} onPress={() => setPostFilterCategory(v as any)}>
                      <Pill
                        text={v === 'ALL' ? 'All' : v}
                        active={postFilterCategory === (v as any)}
                      />
                    </Pressable>
                  ))}
                </View>

                <PrimaryButton label="Refresh" onPress={() => void reloadPosts()} />
              </Card>
              {posts.map((p) => (
                <Card key={p.id}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Link href={{ pathname: '/profile/[id]', params: { id: p.author.id } }}>
                      <Text style={{ fontWeight: '800' }}>@{p.author.username}</Text>
                    </Link>
                    <Link href={{ pathname: '/post/[id]', params: { id: p.id } }}>
                      <Text style={{ opacity: 0.7 }}>{new Date(p.createdAt).toLocaleString()}</Text>
                    </Link>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                    <Pill text={p.category} />
                    {p.character ? (
                      <Link href={{ pathname: '/characters/[id]', params: { id: p.character.id } }}>
                        <Pill text={p.character.name} />
                      </Link>
                    ) : null}
                  </View>
                  {p.imageUrl ? (
                    <Link href={{ pathname: '/post/[id]', params: { id: p.id } }}>
                      <Image
                        source={{ uri: `${apiBaseUrl}${p.imageUrl}` }}
                        style={{ width: '100%', height: 220, borderRadius: 14, marginTop: 8 }}
                        resizeMode="cover"
                      />
                    </Link>
                  ) : null}
                  <Link href={{ pathname: '/post/[id]', params: { id: p.id } }}>
                    <Text style={{ marginTop: 6, fontSize: 15, lineHeight: 20 }}>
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
                <Text style={{ opacity: 0.75 }}>No posts yet for this title.</Text>
              ) : null}
            </View>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
