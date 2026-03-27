import { useAuth } from '@/auth/AuthProvider';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme/ThemeProvider';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';

export function BottomNav({ active }: { active?: 'home' | 'search' | 'activity' | 'profile' }) {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { user, apiBaseUrl, accessToken } = useAuth();
  const [unreadCount, setUnreadCount] = useState<number>(0);

  useEffect(() => {
    let canceled = false;
    async function fetchUnread() {
      if (!accessToken || !user || !user.onboardingCompleted) {
        setUnreadCount(0);
        return;
      }
      try {
        const res = await fetch(`${apiBaseUrl}/api/activity/unread-count`, {
          headers: { authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('bad');
        const json = (await res.json()) as { unreadCount: number };
        if (!canceled) setUnreadCount(Number(json.unreadCount) || 0);
      } catch {
        if (!canceled) setUnreadCount(0);
      }
    }

    void fetchUnread();
    const id =
      accessToken && user?.onboardingCompleted
        ? setInterval(() => void fetchUnread(), 20000)
        : null;
    return () => {
      canceled = true;
      if (id) clearInterval(id);
    };
  }, [accessToken, apiBaseUrl, user?.id, user?.onboardingCompleted]);

  const itemStyle = (key: 'home' | 'search' | 'activity' | 'profile') => ({
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center' as const,
    backgroundColor: active && active === key ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: theme.colors.border,
  });

  return (
    <View
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 12 + insets.bottom,
        flexDirection: 'row',
        gap: 10,
        padding: 10,
        borderRadius: 16,
        backgroundColor: 'rgba(0,0,0,0.35)',
        borderWidth: 1,
        borderColor: theme.colors.border,
      }}
    >
      <Pressable
        onPress={() => router.push(user && !user.onboardingCompleted ? '/onboarding' : '/')}
        style={itemStyle('home')}
      >
        <AppText style={{ fontWeight: '900' }}>Home</AppText>
      </Pressable>
      <Pressable
        onPress={() => router.push(user && !user.onboardingCompleted ? '/onboarding' : '/search')}
        style={itemStyle('search')}
      >
        <AppText style={{ fontWeight: '900' }}>Search</AppText>
      </Pressable>
      <Pressable
        onPress={() => {
          if (!user) router.push('/login');
          else if (!user.onboardingCompleted) router.push('/onboarding');
          else router.push('/activity');
        }}
        style={itemStyle('activity')}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <AppText style={{ fontWeight: '900' }}>Inbox</AppText>
          {unreadCount > 0 ? (
            <View
              style={{
                minWidth: 18,
                height: 18,
                paddingHorizontal: 6,
                borderRadius: 999,
                backgroundColor: 'rgba(239,68,68,0.85)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText style={{ fontSize: 12, fontWeight: '900', color: 'white' }}>
                {unreadCount > 99 ? '99+' : String(unreadCount)}
              </AppText>
            </View>
          ) : null}
        </View>
      </Pressable>
      <Pressable
        onPress={() => {
          if (user && !user.onboardingCompleted) {
            router.push('/onboarding');
            return;
          }
          if (user) router.push({ pathname: '/profile/[id]', params: { id: user.id } });
          else router.push('/login');
        }}
        style={itemStyle('profile')}
      >
        <AppText style={{ fontWeight: '900' }}>Profile</AppText>
      </Pressable>
    </View>
  );
}
