import { useAuth } from '@/auth/AuthProvider';
import { BottomNav } from '@/components/BottomNav';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/ui/AppHeader';
import { AppText as Text } from '@/components/ui/AppText';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pill } from '@/components/ui/Pill';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

type ListDetail = {
  item: {
    id: string;
    userId: string;
    name: string;
    description: string | null;
    isPublic: boolean;
    itemCount: number;
  };
  owner: { id: string; username: string; displayName: string | null; avatarUrl: string | null };
  items: Array<{
    id: string;
    position: number;
    note: string | null;
    media: {
      id: string;
      type: 'ANIME' | 'MANGA';
      titleRomaji: string;
      titleEnglish: string | null;
    };
  }>;
};

export default function ListScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { authFetch } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ListDetail | null>(null);

  const title = useMemo(() => data?.item.name ?? 'List', [data]);

  useEffect(() => {
    let canceled = false;
    async function run() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const res = await authFetch(`/api/custom-lists/${id}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as ListDetail;
        if (canceled) return;
        setData(json);
      } catch (e) {
        if (canceled) return;
        setError(e instanceof Error ? e.message : 'Failed to load list');
        setData(null);
      } finally {
        if (!canceled) setLoading(false);
      }
    }
    void run();
    return () => {
      canceled = true;
    };
  }, [authFetch, id]);

  return (
    <Screen footer={<BottomNav />}>
      <View style={{ gap: 16 }}>
        <AppHeader
          title={title}
          subtitle={data ? `@${data.owner.username}` : null}
          right={
            data ? (
              <Link href={{ pathname: '/profile/[id]', params: { id: data.owner.id } }}>
                <Text style={{ opacity: 0.85, fontWeight: '800' }}>Owner</Text>
              </Link>
            ) : null
          }
        />

        {loading ? <ActivityIndicator /> : null}
        {error ? <Callout kind="error" text={error} /> : null}

        {!loading && !data ? (
          <EmptyState
            title="List not found"
            description="This list may be private or deleted."
            action={
              <Link href="/">
                <Text style={{ fontWeight: '900', opacity: 0.9 }}>Go home</Text>
              </Link>
            }
          />
        ) : null}

        {data ? (
          <>
            <Card>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 20, fontWeight: '900' }}>{data.item.name}</Text>
                {data.item.description ? (
                  <Text style={{ opacity: 0.8 }}>{data.item.description}</Text>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Pill text={`${data.item.itemCount} items`} />
                  <Pill text={data.item.isPublic ? 'Public' : 'Private'} />
                </View>
              </View>
            </Card>

            <View style={{ gap: 10 }}>
              <SectionHeader title="Entries" />
              {data.items.map((it) => (
                <Link
                  key={it.id}
                  href={{
                    pathname: it.media.type === 'MANGA' ? '/manga/[id]' : '/anime/[id]',
                    params: { id: it.media.id },
                  }}
                >
                  <Card>
                    <Text style={{ fontWeight: '900' }}>
                      #{it.position} {it.media.titleEnglish ?? it.media.titleRomaji}
                    </Text>
                    {it.note ? <Text style={{ opacity: 0.8 }}>{it.note}</Text> : null}
                  </Card>
                </Link>
              ))}
              {data.items.length === 0 ? (
                <EmptyState
                  title="No entries yet"
                  description='Add anime or manga from its detail page ("Add to custom list").'
                  action={
                    <Link href="/search">
                      <Text style={{ fontWeight: '900', opacity: 0.9 }}>Search</Text>
                    </Link>
                  }
                />
              ) : null}
            </View>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
