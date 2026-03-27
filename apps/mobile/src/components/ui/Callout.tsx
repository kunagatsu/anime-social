import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';

export function Callout({ kind, text }: { kind: 'error' | 'success' | 'info'; text: string }) {
  const palette =
    kind === 'error'
      ? { bg: 'rgba(239,68,68,0.14)', border: 'rgba(239,68,68,0.22)', fg: '#fecaca' }
      : kind === 'success'
        ? { bg: 'rgba(16,185,129,0.14)', border: 'rgba(16,185,129,0.22)', fg: '#a7f3d0' }
        : {
            bg: 'rgba(255,255,255,0.06)',
            border: 'rgba(255,255,255,0.10)',
            fg: 'rgba(255,255,255,0.85)',
          };

  return (
    <View
      style={{
        padding: 12,
        borderRadius: 14,
        backgroundColor: palette.bg,
        borderWidth: 1,
        borderColor: palette.border,
      }}
    >
      <AppText style={{ color: palette.fg }}>{text}</AppText>
    </View>
  );
}
