import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform, useColorScheme } from 'react-native';
import {
  buildCalendarTheme,
  darkColors,
  lightColors,
  type ThemeColors,
  type ThemeScheme,
} from '@/theme';

const THEME_KEY = 'theme_scheme';

interface ThemeContextValue {
  scheme: ThemeScheme;
  colors: ThemeColors;
  calendarTheme: ReturnType<typeof buildCalendarTheme>;
  toggle: () => void;
  setScheme: (scheme: ThemeScheme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [scheme, setSchemeState] = useState<ThemeScheme>(
    systemScheme === 'dark' ? 'dark' : 'light'
  );

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      void import('@/db/database')
        .then(({ getSetting }) => getSetting(THEME_KEY))
        .then((stored) => {
          if (active && (stored === 'light' || stored === 'dark')) {
            setSchemeState(stored);
          }
        })
        .catch(() => {});
    }, 1000);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const persistScheme = useCallback((next: ThemeScheme) => {
    void import('@/db/database')
      .then(({ setSetting }) => setSetting(THEME_KEY, next))
      .catch(() => {});
  }, []);

  const applyScheme = useCallback(
    (next: ThemeScheme) => {
      setSchemeState(next);
      persistScheme(next);
    },
    [persistScheme]
  );

  const toggle = useCallback(() => {
    setSchemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      persistScheme(next);
      return next;
    });
  }, [persistScheme]);

  const value = useMemo<ThemeContextValue>(() => {
    const colors = scheme === 'dark' ? darkColors : lightColors;
    return {
      scheme,
      colors,
      calendarTheme: buildCalendarTheme(colors),
      toggle,
      setScheme: applyScheme,
    };
  }, [scheme, toggle, applyScheme]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const timer = setTimeout(() => {
      void import('expo-navigation-bar')
        .then((NavigationBar) => {
          NavigationBar.setStyle(value.scheme === 'dark' ? 'dark' : 'light');
        })
        .catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [value.scheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
