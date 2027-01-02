import { Stack } from 'expo-router';

export default function ProgressLayout() {
  return (
    <Stack>
      <Stack.Screen name="progress" options={{ title: 'Fortschritt', headerLargeTitle: true }} />
      <Stack.Screen name="exercise/[id]" options={{ title: 'Übung' }} />
      <Stack.Screen name="muscle/[id]" options={{ title: 'Muskel' }} />
    </Stack>
  );
}
