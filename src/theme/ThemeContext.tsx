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
import * as NavigationBar from 'expo-navigation-bar';
import { getSetting, setSetting } from '@/db/database';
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
    getSetting(THEME_KEY)
      .then((stored) => {
        if (active && (stored === 'light' || stored === 'dark')) {
          setSchemeState(stored);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const applyScheme = useCallback((next: ThemeScheme) => {
    setSchemeState(next);
    setSetting(THEME_KEY, next).catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    setSchemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      setSetting(THEME_KEY, next).catch(() => {});
      return next;
    });
  }, []);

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
    try {
      NavigationBar.setStyle(value.scheme === 'dark' ? 'dark' : 'light');
    } catch {
      // setStyle unavailable on this platform/version
    }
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
