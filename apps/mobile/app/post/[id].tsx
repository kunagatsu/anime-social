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
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, TextInput, View } from 'react-native';

type PostDetail = {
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
    titleRomaji: string;
    titleEnglish: string | null;
  };
  character: { id: string; slug: string; name: string; imageUrl: string | null } | null;
  comments: Array<{
    id: string;
    content: string;
    createdAt: string;
    author: { id: string; username: string };
  }>;
};

export default function PostScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { accessToken, apiBaseUrl, authFetch } = useAuth();
  const [loading, setLoading] = useState(true);
  const [post, setPost] = useState<PostDetail | null>(null);
  const [comment, setComment] = useState('');
  const [savingComment, setSavingComment] = useState(false);
  const [savingLike, setSavingLike] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(`/api/posts/${id}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { item: PostDetail };
      setPost(json.item);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
      setPost(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, accessToken]);

  async function toggleLike() {
    if (!post || !id) return;
    if (!accessToken) {
      router.push('/login');
      return;
    }
    if (savingLike) return;
    setSavingLike(true);
    setError(null);
    try {
      const res = await authFetch(`/api/posts/${id}/like`, {
        method: post.likedByMe ? 'DELETE' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to like');
    } finally {
      setSavingLike(false);
    }
  }

  async function addComment() {
    if (!id) return;
    if (!accessToken) {
      router.push('/login');
      return;
    }
    const content = comment.trim();
    if (!content) return;
    if (savingComment) return;
    setSavingComment(true);
    setError(null);
    try {
      const res = await authFetch(`/api/posts/${id}/comments`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setComment('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to comment');
    } finally {
      setSavingComment(false);
    }
  }

  return (
    <Screen footer={<BottomNav />}>
      <View style={{ gap: 16 }}>
        <AppHeader
          title="Post"
          subtitle={post ? new Date(post.createdAt).toLocaleString() : null}
          right={
            <Link href="/">
              <Text style={{ opacity: 0.85, fontWeight: '800' }}>Home</Text>
            </Link>
          }
        />

        {loading ? <ActivityIndicator /> : null}
        {error ? <Callout kind="error" text={error} /> : null}

        {!loading && post ? (
          <>
            <Card>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Link href={{ pathname: '/profile/[id]', params: { id: post.author.id } }}>
                  <Text style={{ fontWeight: '800' }}>@{post.author.username}</Text>
                </Link>
                <Text style={{ opacity: 0.7 }}>{new Date(post.createdAt).toLocaleString()}</Text>
              </View>

              <Link
                href={{
                  pathname: post.media.type === 'MANGA' ? '/manga/[id]' : '/anime/[id]',
                  params: { id: post.media.id },
                }}
              >
                <Text style={{ opacity: 0.75 }}>
                  {post.media.type === 'MANGA' ? 'Manga' : 'Anime'}:{' '}
                  {post.media.titleEnglish ?? post.media.titleRomaji}
                </Text>
              </Link>

              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                <Pill text={post.category} />
                {post.character ? (
                  <Link href={{ pathname: '/characters/[id]', params: { id: post.character.id } }}>
                    <Pill text={post.character.name} />
                  </Link>
                ) : null}
              </View>

              {post.imageUrl ? (
                <Image
                  source={{ uri: `${apiBaseUrl}${post.imageUrl}` }}
                  style={{ width: '100%', height: 260, borderRadius: 14, marginTop: 8 }}
                  resizeMode="cover"
                />
              ) : null}

              {post.content ? (
                <Text style={{ marginTop: 6, fontSize: 15, lineHeight: 20 }}>{post.content}</Text>
              ) : post.imageUrl ? (
                <Text style={{ marginTop: 6, fontSize: 15, lineHeight: 20, opacity: 0.75 }}>
                  Image post
                </Text>
              ) : null}

              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                <Pill text={`${post.likeCount} likes`} />
                <Pill text={`${post.commentCount} comments`} />
              </View>

              <PrimaryButton
                label={post.likedByMe ? 'Unlike' : 'Like'}
                onPress={() => void toggleLike()}
                loading={savingLike}
              />
            </Card>

            <Card>
              <Text style={{ fontWeight: '800' }}>Add comment</Text>
              {!accessToken ? (
                <Text style={{ opacity: 0.8 }}>
                  <Link href="/login">Log in</Link> to comment.
                </Text>
              ) : (
                <>
                  <TextInput
                    value={comment}
                    onChangeText={setComment}
                    placeholder="Write a comment..."
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor: 'rgba(0,0,0,0.25)',
                      color: 'white',
                      minHeight: 76,
                      textAlignVertical: 'top',
                    }}
                    multiline
                  />
                  <PrimaryButton
                    label="Comment"
                    onPress={() => void addComment()}
                    loading={savingComment}
                    disabled={!comment.trim()}
                  />
                </>
              )}
            </Card>

            <View style={{ gap: 10 }}>
              <Text style={{ fontSize: 18, fontWeight: '800' }}>Comments</Text>
              {post.comments.map((c) => (
                <Card key={c.id}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Link href={{ pathname: '/profile/[id]', params: { id: c.author.id } }}>
                      <Text style={{ fontWeight: '800' }}>@{c.author.username}</Text>
                    </Link>
                    <Text style={{ opacity: 0.7 }}>{new Date(c.createdAt).toLocaleString()}</Text>
                  </View>
                  <Text style={{ marginTop: 6 }}>{c.content}</Text>
                </Card>
              ))}
              {post.comments.length === 0 ? (
                <Text style={{ opacity: 0.75 }}>No comments yet.</Text>
              ) : null}
            </View>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
