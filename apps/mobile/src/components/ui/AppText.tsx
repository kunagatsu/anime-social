import type { TextProps } from 'react-native';
import { Text } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export function AppText({ style, ...props }: TextProps) {
  const theme = useTheme();
  return <Text {...props} style={[{ color: theme.colors.text }, style]} />;
}
