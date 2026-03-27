import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export function Card({ children }: PropsWithChildren) {
  const theme = useTheme();
  return (
    <View
      style={{
        padding: 14,
        borderRadius: 14,
        backgroundColor: theme.colors.card,
        borderWidth: 1,
        borderColor: theme.colors.border,
        gap: 10,
      }}
    >
      {children}
    </View>
  );
}
