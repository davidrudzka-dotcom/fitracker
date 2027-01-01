import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { SQLiteProvider } from 'expo-sqlite';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { migrateDatabase } from '@/db/schema';

export default function RootLayout() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SQLiteProvider databaseName="fittracker.db" onInit={migrateDatabase}>
        <NativeTabs tintColor={colors.tint}>
          <NativeTabs.Trigger name="(training)">
            <NativeTabs.Trigger.Label>Training</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf="dumbbell.fill" md="fitness_center" />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="(food)">
            <NativeTabs.Trigger.Label>Ernährung</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf="fork.knife" md="restaurant" />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="(progress)">
            <NativeTabs.Trigger.Label>Fortschritt</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf="chart.line.uptrend.xyaxis" md="trending_up" />
          </NativeTabs.Trigger>
        </NativeTabs>
      </SQLiteProvider>
    </ThemeProvider>
  );
}
