import { ActivityIndicator, Pressable } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme/ThemeProvider';

export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const isDisabled = Boolean(disabled) || Boolean(loading);
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={{
        paddingVertical: 12,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.10)',
        alignItems: 'center',
        opacity: isDisabled ? 0.6 : 1,
      }}
    >
      {loading ? (
        <ActivityIndicator color={theme.colors.text} />
      ) : (
        <AppText style={{ fontWeight: '800' }}>{label}</AppText>
      )}
    </Pressable>
  );
}
