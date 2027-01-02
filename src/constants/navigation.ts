import type { NativeStackNavigationOptions } from 'expo-router';

/** Shared header look for every stack: no hairline, chevron-only back button. */
export const STACK_OPTIONS: NativeStackNavigationOptions = {
  headerShadowVisible: false,
  headerLargeTitleShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal',
};
