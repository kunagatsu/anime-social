import { colors } from '@/theme/colors';
import { PropsWithChildren, createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

export type AppTheme = {
  mode: 'light' | 'dark';
  colors: {
    background: string;
    text: string;
    card: string;
    border: string;
  };
};

const ThemeContext = createContext<AppTheme | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const scheme = useColorScheme();
  const mode: AppTheme['mode'] = scheme === 'dark' ? 'dark' : 'light';

  const value = useMemo<AppTheme>(() => {
    const palette = mode === 'dark' ? colors.dark : colors.light;
    return { mode, colors: palette };
  }, [mode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used within ThemeProvider');
  return theme;
}
