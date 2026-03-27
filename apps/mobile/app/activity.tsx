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
import { Link, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

type ActivityItem = {
  id: string;
  type: 'POST_LIKED' | 'POST_COMMENTED' | 'USER_FOLLOWED';
  createdAt: string;
  readAt: string | null;
  actor: { id: string; username: string; displayName: string | null; avatarUrl: string | null };
  post: {
    id: string;
    anime: { id: string; titleRomaji: string; titleEnglish: string | null } | null;
  } | null;
  comment: { id: string; content: string } | null;
};

export default function ActivityScreen() {
  const router = useRouter();
  const { apiBaseUrl, accessToken, user, authFetch } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [items, setItems] = useState<ActivityItem[]>([]);

  const canView = Boolean(accessToken);

  useEffect(() => {
    if (user && !user.onboardingCompleted) router.replace('/onboarding');
  }, [router, user]);

  async function load() {
    if (!accessToken) {
      setLoading(false);
      setUnreadCount(0);
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/activity?limit=40', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { unreadCount: number; items: ActivityItem[] };
      setUnreadCount(Number(json.unreadCount) || 0);
      setItems((json.items ?? []) as ActivityItem[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load activity');
      setUnreadCount(0);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBaseUrl, accessToken]);

  async function markAllRead() {
    if (!accessToken) {
      router.push('/login');
      return;
    }
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch('/api/activity/read-all', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to mark read');
    } finally {
      setSaving(false);
    }
  }

  async function openItem(a: ActivityItem) {
    if (!accessToken) {
      router.push('/login');
      return;
    }
    setError(null);
    try {
      if (!a.readAt) {
        await authFetch(`/api/activity/${a.id}/read`, { method: 'POST' });
      }
    } catch {
      // ignore
    }

    if (a.type === 'USER_FOLLOWED') {
      router.push({ pathname: '/profile/[id]', params: { id: a.actor.id } });
      return;
    }
    if (a.post?.id) {
      router.push({ pathname: '/post/[id]', params: { id: a.post.id } });
      return;
    }
    router.push({ pathname: '/profile/[id]', params: { id: a.actor.id } });
  }

  const subtitle = useMemo(() => {
    if (!canView) return 'Log in to see your inbox.';
    if (unreadCount > 0) return `${unreadCount} unread`;
    return 'All caught up.';
  }, [canView, unreadCount]);

  return (
    <Screen footer={<BottomNav active="activity" />}>
      <View style={{ gap: 16 }}>
        <AppHeader
          title="Inbox"
          subtitle={subtitle}
          showBack={false}
          right={
            canView ? (
              <Pressable onPress={() => void markAllRead()} disabled={saving}>
                <Text style={{ opacity: 0.9, fontWeight: '900' }}>
                  {saving ? '...' : 'Read all'}
                </Text>
              </Pressable>
            ) : (
              <Link href="/login">
                <Text style={{ opacity: 0.9, fontWeight: '900' }}>Log in</Text>
              </Link>
            )
          }
        />

        {loading ? <ActivityIndicator /> : null}
        {error ? <Callout kind="error" text={error} /> : null}

        {!canView && !loading ? (
          <EmptyState
            title="Sign in to view activity"
            description="Likes, comments, and follows show up here."
            action={<PrimaryButton label="Log in" onPress={() => router.push('/login')} />}
          />
        ) : null}

        {canView && !loading && items.length === 0 ? (
          <EmptyState
            title="No activity yet"
            description="Like a post, comment, or follow someone to see your inbox light up."
            action={
              <Link href="/">
                <Text style={{ fontWeight: '900', opacity: 0.9 }}>Go home</Text>
              </Link>
            }
          />
        ) : null}

        {canView && items.length > 0 ? (
          <View style={{ gap: 10 }}>
            <SectionHeader title="Recent" />
            {items.map((a) => {
              const actorLabel = a.actor.displayName ?? `@${a.actor.username}`;
              const unread = !a.readAt;
              const line =
                a.type === 'POST_LIKED'
                  ? `${actorLabel} liked your post`
                  : a.type === 'POST_COMMENTED'
                    ? `${actorLabel} commented on your post`
                    : `${actorLabel} followed you`;

              const context =
                a.type !== 'USER_FOLLOWED'
                  ? a.post?.anime
                    ? `Anime: ${a.post.anime.titleEnglish ?? a.post.anime.titleRomaji}`
                    : null
                  : null;

              return (
                <Pressable key={a.id} onPress={() => void openItem(a)}>
                  <Card>
                    <View
                      style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}
                    >
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={{ fontWeight: '900' }}>{line}</Text>
                        {context ? <Text style={{ opacity: 0.75 }}>{context}</Text> : null}
                        {a.comment?.content ? (
                          <Text style={{ opacity: 0.85 }} numberOfLines={2}>
                            “{a.comment.content}”
                          </Text>
                        ) : null}
                        <Text style={{ opacity: 0.65 }}>
                          {new Date(a.createdAt).toLocaleString()}
                        </Text>
                      </View>
                      {unread ? <Pill text="Unread" /> : <Pill text="Read" />}
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
