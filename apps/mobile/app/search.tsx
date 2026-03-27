import { BottomNav } from '@/components/BottomNav';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/ui/AppHeader';
import { Callout } from '@/components/ui/Callout';
import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { AppText as Text } from '@/components/ui/AppText';
import { useAuth } from '@/auth/AuthProvider';
import { Link, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

type MediaItem = {
  id: string;
  type: 'ANIME' | 'MANGA';
  slug: string;
  titleRomaji: string;
  titleEnglish: string | null;
  averageScore: number | null;
  seasonLabel?: string | null;
  community?: { postCount?: number; listEntryCount?: number } | null;
};

type CharacterItem = {
  id: string;
  slug: string;
  name: string;
  nameNative: string | null;
  imageUrl: string | null;
  media: {
    id: string;
    type: 'ANIME' | 'MANGA';
    slug: string;
    titleRomaji: string;
    titleEnglish: string | null;
    coverImageUrl: string | null;
  };
};

export default function SearchScreen() {
  const router = useRouter();
  const { apiBaseUrl, user } = useAuth();
  const [mode, setMode] = useState<'MEDIA' | 'CHARACTERS'>('MEDIA');
  const [q, setQ] = useState('');
  const [type, setType] = useState<'ALL' | 'ANIME' | 'MANGA'>('ALL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [characterItems, setCharacterItems] = useState<CharacterItem[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (user && !user.onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [router, user]);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const query = q.trim();
    if (!query) {
      setItems([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    timerRef.current = setTimeout(async () => {
      try {
        if (mode === 'MEDIA') {
          const typeParam = type === 'ALL' ? '' : `&type=${encodeURIComponent(type)}`;
          const res = await fetch(
            `${apiBaseUrl}/api/media/search?q=${encodeURIComponent(query)}&limit=20${typeParam}`,
          );
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const json = (await res.json()) as { items: MediaItem[] };
          setItems(json.items ?? []);
          setCharacterItems([]);
        } else {
          const mt = type === 'ALL' ? '' : `&mediaType=${encodeURIComponent(type)}`;
          const res = await fetch(
            `${apiBaseUrl}/api/characters/search?q=${encodeURIComponent(query)}&limit=20${mt}`,
          );
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const json = (await res.json()) as { items: CharacterItem[] };
          setCharacterItems(json.items ?? []);
          setItems([]);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Search failed');
        setItems([]);
        setCharacterItems([]);
      } finally {
        setLoading(false);
      }
    }, 250) as unknown as number;

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [apiBaseUrl, mode, q, type]);

  return (
    <Screen footer={<BottomNav active="search" />}>
      <View style={{ gap: 16 }}>
        <AppHeader
          title="Search"
          subtitle="Local catalog (seeded + imported)."
          right={
            <Link href="/">
              <Text style={{ opacity: 0.85, fontWeight: '800' }}>Home</Text>
            </Link>
          }
          showBack={false}
        />

        <Card>
          <Text style={{ fontSize: 18, fontWeight: '800' }}>Search</Text>
          <Text style={{ opacity: 0.75 }}>Local catalog (titles + characters).</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <Pressable onPress={() => setMode('MEDIA')}>
              <Pill text="Titles" active={mode === 'MEDIA'} />
            </Pressable>
            <Pressable onPress={() => setMode('CHARACTERS')}>
              <Pill text="Characters" active={mode === 'CHARACTERS'} />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <Pressable onPress={() => setType('ALL')}>
              <Pill text="All" active={type === 'ALL'} />
            </Pressable>
            <Pressable onPress={() => setType('ANIME')}>
              <Pill text="Anime" active={type === 'ANIME'} />
            </Pressable>
            <Pressable onPress={() => setType('MANGA')}>
              <Pill text="Manga" active={type === 'MANGA'} />
            </Pressable>
          </View>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search by title or slug..."
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={{
              padding: 12,
              borderRadius: 12,
              backgroundColor: 'rgba(0,0,0,0.25)',
              color: 'white',
            }}
            autoFocus
          />
          {loading ? <ActivityIndicator /> : null}
          {error ? <Callout kind="error" text={error} /> : null}
          {!loading &&
          !error &&
          q.trim() &&
          (mode === 'MEDIA' ? items.length === 0 : characterItems.length === 0) ? (
            <Text style={{ opacity: 0.7 }}>No results in the local catalog.</Text>
          ) : null}
        </Card>

        <View style={{ gap: 10 }}>
          {mode === 'MEDIA'
            ? items.map((a) => (
                <Card key={a.id}>
                  <Link
                    href={{
                      pathname: a.type === 'MANGA' ? '/manga/[id]' : '/anime/[id]',
                      params: { id: a.id },
                    }}
                  >
                    <Text style={{ fontWeight: '800' }}>{a.titleEnglish ?? a.titleRomaji}</Text>
                    <Text style={{ opacity: 0.7, marginTop: 2 }}>
                      {a.type === 'MANGA' ? 'Manga' : (a.seasonLabel ?? a.titleRomaji)}
                    </Text>
                    {a.community ? (
                      <Text style={{ opacity: 0.7, marginTop: 6 }}>
                        {a.community.postCount ?? 0} posts / {a.community.listEntryCount ?? 0} list
                        entries
                      </Text>
                    ) : null}
                    {typeof a.averageScore === 'number' ? (
                      <Text style={{ opacity: 0.7, marginTop: 6 }}>Score: {a.averageScore}</Text>
                    ) : null}
                  </Link>
                </Card>
              ))
            : characterItems.map((c) => (
                <Card key={c.id}>
                  <Link href={{ pathname: '/characters/[id]', params: { id: c.id } }}>
                    <Text style={{ fontWeight: '800' }}>{c.name}</Text>
                    <Text style={{ opacity: 0.7, marginTop: 2 }}>
                      Character Â· {c.media.titleEnglish ?? c.media.titleRomaji}
                    </Text>
                    <Text style={{ opacity: 0.7, marginTop: 6 }}>
                      {c.media.type === 'MANGA' ? 'Manga' : 'Anime'} Â· {c.media.titleRomaji}
                    </Text>
                  </Link>
                </Card>
              ))}
        </View>
      </View>
    </Screen>
  );
}
