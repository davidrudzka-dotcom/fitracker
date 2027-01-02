import { Stack } from 'expo-router';

import { STACK_OPTIONS } from '@/constants/navigation';

export default function ProgressLayout() {
  return (
    <Stack screenOptions={STACK_OPTIONS}>
      <Stack.Screen name="progress" options={{ title: 'Fortschritt', headerLargeTitle: true }} />
      <Stack.Screen name="exercise/[id]" options={{ title: 'Übung' }} />
      <Stack.Screen name="muscle/[id]" options={{ title: 'Muskel' }} />
    </Stack>
  );
}
