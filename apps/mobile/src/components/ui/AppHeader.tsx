import type { ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme/ThemeProvider';

export function AppHeader({
  title,
  subtitle,
  right,
  backLabel = 'Back',
  showBack = true,
}: {
  title: string;
  subtitle?: string | null;
  right?: ReactNode;
  backLabel?: string;
  showBack?: boolean;
}) {
  const router = useRouter();
  const theme = useTheme();

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: theme.colors.card,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            <AppText style={{ fontWeight: '800', opacity: 0.92 }}>{`<- ${backLabel}`}</AppText>
          </Pressable>
        ) : (
          <View />
        )}

        {right ? <View>{right}</View> : <View />}
      </View>

      <View style={{ gap: 4 }}>
        <AppText style={{ fontSize: 26, fontWeight: '900' }}>{title}</AppText>
        {subtitle ? <AppText style={{ opacity: 0.75 }}>{subtitle}</AppText> : null}
      </View>
    </View>
  );
}
