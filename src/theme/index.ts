export type ThemeScheme = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  primary: string;
  primaryLight: string;
  primaryDark: string;
  accent: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderLight: string;
  success: string;
  warning: string;
  danger: string;
  dot: string;
  shadow: string;
}

export const lightColors: ThemeColors = {
  background: '#F5F0E8',
  surface: '#FFFCF7',
  surfaceElevated: '#FFFFFF',
  primary: '#5C7A5E',
  primaryLight: '#E8F0E9',
  primaryDark: '#3D5240',
  accent: '#C4A882',
  text: '#2C2A26',
  textSecondary: '#6B6560',
  textMuted: '#9C9690',
  border: '#E8E2D8',
  borderLight: '#F0EBE3',
  success: '#6B8F71',
  warning: '#C4A882',
  danger: '#B87B7B',
  dot: '#5C7A5E',
  shadow: 'rgba(44, 42, 38, 0.08)',
};

export const darkColors: ThemeColors = {
  background: '#17181A',
  surface: '#1F2124',
  surfaceElevated: '#282B2F',
  primary: '#7FB08A',
  primaryLight: '#26332A',
  primaryDark: '#9BCBA6',
  accent: '#D4B892',
  text: '#ECEAE4',
  textSecondary: '#ACA79E',
  textMuted: '#726D66',
  border: '#3A3D42',
  borderLight: '#2E3135',
  success: '#7FB08A',
  warning: '#D4B892',
  danger: '#D48B8B',
  dot: '#7FB08A',
  shadow: 'rgba(0, 0, 0, 0.45)',
};

/** Static default palette for non-themed contexts (fallback). */
export const colors = lightColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
};

export const typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, lineHeight: 34 },
  h2: { fontSize: 22, fontWeight: '600' as const, lineHeight: 28 },
  h3: { fontSize: 18, fontWeight: '600' as const, lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  bodySmall: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
  label: { fontSize: 13, fontWeight: '600' as const, lineHeight: 18, letterSpacing: 0.3 },
};

export function buildCalendarTheme(c: ThemeColors) {
  return {
    backgroundColor: c.surface,
    calendarBackground: c.surface,
    textSectionTitleColor: c.textSecondary,
    selectedDayBackgroundColor: c.primary,
    selectedDayTextColor: c.surfaceElevated,
    todayTextColor: c.primary,
    dayTextColor: c.text,
    textDisabledColor: c.textMuted,
    dotColor: c.primary,
    selectedDotColor: c.surfaceElevated,
    arrowColor: c.primary,
    monthTextColor: c.text,
    textDayFontWeight: '400' as const,
    textMonthFontWeight: '600' as const,
    textDayHeaderFontWeight: '500' as const,
    textDayFontSize: 16,
    textMonthFontSize: 18,
    textDayHeaderFontSize: 13,
  };
}

/** Static light calendar theme (fallback). */
export const calendarTheme = buildCalendarTheme(lightColors);
