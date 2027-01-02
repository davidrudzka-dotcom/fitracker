import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { Button, Label, Screen } from '@/components/ui';
import { WorkoutEditor } from '@/components/workout-editor';
import { Icons } from '@/constants/icons';
import { deleteWorkout, getWorkout, type Workout } from '@/db/training';
import { formatDateTime } from '@/lib/format';

/** A past workout: view and correct its sets, or delete it. */
export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const workoutId = Number(id);
  const db = useSQLiteContext();
  const [workout, setWorkout] = useState<Workout | null>(null);

  useEffect(() => {
    getWorkout(db, workoutId).then(setWorkout);
  }, [db, workoutId]);

  function onDelete() {
    Alert.alert('Training löschen?', 'Alle Sätze dieses Trainings werden gelöscht.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: async () => {
          await deleteWorkout(db, workoutId);
          router.back();
        },
      },
    ]);
  }

  if (!workout) return <Screen />;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Training' }} />
      <Label
        secondary
        size={13}
        weight="700"
        style={{ textTransform: 'uppercase', letterSpacing: 0.8, paddingHorizontal: 4 }}>
        {formatDateTime(workout.started_at)}
      </Label>
      <WorkoutEditor initialWorkoutId={workoutId} />
      <Button title="Training löschen" icon={Icons.trash} variant="danger" onPress={onDelete} />
    </Screen>
  );
}
