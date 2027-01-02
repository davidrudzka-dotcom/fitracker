import { Stack } from 'expo-router';

import { STACK_OPTIONS } from '@/constants/navigation';

export default function FoodLayout() {
  return (
    <Stack screenOptions={STACK_OPTIONS}>
      <Stack.Screen name="food" options={{ title: 'Ernährung', headerLargeTitle: true }} />
      <Stack.Screen name="food-search" options={{ title: 'Lebensmittel suchen' }} />
      <Stack.Screen name="add-food" options={{ title: 'Eintragen' }} />
      <Stack.Screen
        name="scan"
        options={{ title: 'Barcode scannen', presentation: 'fullScreenModal', headerShown: false }}
      />
      <Stack.Screen name="goals" options={{ title: 'Tagesziele', presentation: 'modal' }} />
    </Stack>
  );
}
