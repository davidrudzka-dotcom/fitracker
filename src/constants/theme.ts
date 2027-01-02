import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0B0B0F',
    background: '#F2F2F6',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#ECECF1',
    textSecondary: '#6B6B76',
    border: 'rgba(60,60,67,0.12)',
    cardBorder: 'rgba(0,0,0,0.04)',
    tint: '#F45D22',
    tintSoft: 'rgba(244,93,34,0.12)',
    tintText: '#FFFFFF',
    danger: '#E5372C',
    dangerSoft: 'rgba(229,55,44,0.10)',
    success: '#1FA64A',
  },
  dark: {
    text: '#F5F5F7',
    background: '#09090B',
    backgroundElement: '#16161A',
    backgroundSelected: '#24242A',
    textSecondary: '#8E8E99',
    border: 'rgba(255,255,255,0.08)',
    cardBorder: 'rgba(255,255,255,0.06)',
    tint: '#FF6B35',
    tintSoft: 'rgba(255,107,53,0.16)',
    tintText: '#FFFFFF',
    danger: '#FF453A',
    dangerSoft: 'rgba(255,69,58,0.16)',
    success: '#30D158',
  },
} as const;

/** Hero gradient (stopwatch, calorie ring): warm orange to pink. */
export const Gradient = ['#FF8A3D', '#FF3D6E'] as const;

export const Radius = {
  small: 12,
  medium: 16,
  card: 24,
  pill: 999,
} as const;

/** Fixed colors for the three macronutrients; same in light and dark mode. */
export const MacroColors = {
  protein: '#2F80ED',
  carbs: '#F2A900',
  fat: '#D6457A',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;
