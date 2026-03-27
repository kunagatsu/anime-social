import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme/ThemeProvider';

export function Pill({ text, active }: { text: string; active?: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: active ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.25)',
        borderWidth: 1,
        borderColor: active ? 'rgba(255,255,255,0.28)' : theme.colors.border,
      }}
    >
      <AppText style={{ fontSize: 12, opacity: 0.85 }}>{text}</AppText>
    </View>
  );
}
