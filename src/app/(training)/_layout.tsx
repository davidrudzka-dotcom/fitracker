import { Stack } from 'expo-router';

import { STACK_OPTIONS } from '@/constants/navigation';

export default function TrainingLayout() {
  return (
    <Stack screenOptions={STACK_OPTIONS}>
      <Stack.Screen name="index" options={{ title: 'Training', headerLargeTitle: true }} />
      <Stack.Screen name="workout/[id]" options={{ title: 'Training' }} />
    </Stack>
  );
}
