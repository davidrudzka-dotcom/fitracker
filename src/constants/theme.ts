import '@/global.css';

import { Platform } from 'react-native';

/**
 * iOS grouped look: grey page, white (dark: graphite) sections, system greys and
 * separators, and one accent colour (orange) for everything interactive.
 */
export const Colors = {
  light: {
    text: '#000000',
    background: '#F2F2F7',
    backgroundElement: '#FFFFFF',
    backgroundSelected: 'rgba(118,118,128,0.12)',
    textSecondary: '#8A8A8E',
    border: 'rgba(60,60,67,0.2)',
    tint: '#F45D22',
    tintSoft: 'rgba(244,93,34,0.12)',
    tintText: '#FFFFFF',
    danger: '#FF3B30',
    dangerSoft: 'rgba(255,59,48,0.12)',
    success: '#34C759',
  },
  dark: {
    text: '#FFFFFF',
    background: '#000000',
    backgroundElement: '#1C1C1E',
    backgroundSelected: 'rgba(118,118,128,0.24)',
    textSecondary: '#98989F',
    border: 'rgba(84,84,88,0.6)',
    tint: '#FF6B35',
    tintSoft: 'rgba(255,107,53,0.16)',
    tintText: '#FFFFFF',
    danger: '#FF453A',
    dangerSoft: 'rgba(255,69,58,0.16)',
    success: '#30D158',
  },
} as const;

export const Radius = {
  small: 10,
  medium: 14,
  card: 20,
  pill: 999,
} as const;

/** Fixed colors for the three macronutrients (iOS blue, yellow, pink). */
export const MacroColors = {
  protein: '#0A84FF',
  carbs: '#FFB800',
  fat: '#FF375F',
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
