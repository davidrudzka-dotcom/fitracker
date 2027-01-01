import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Alert, View } from 'react-native';

import { ExercisePicker } from '@/components/exercise-picker';
import { Button, Card, Divider, Field, Label, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  addSet,
  deleteSet,
  deleteWorkout,
  finishWorkout,
  getPreviousSets,
  getWorkout,
  listExercises,
  listSets,
  type Exercise,
  type Workout,
  type WorkoutSet,
} from '@/db/training';
import { useTheme } from '@/hooks/use-theme';
import { estimateOneRepMax, formatDateTime, formatNumber, parseDecimal } from '@/lib/format';

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const workoutId = Number(id);
  const db = useSQLiteContext();

  const [workout, setWorkout] = useState<Workout | null>(null);
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [exercises, setExercises] = useState<Map<number, Exercise>>(new Map());
  // Exercises added to this session that have no set yet.
  const [pending, setPending] = useState<number[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    Promise.all([getWorkout(db, workoutId), listSets(db, workoutId), listExercises(db)]).then(
      ([w, s, ex]) => {
        setWorkout(w);
        setSets(s);
        setExercises(new Map(ex.map((e) => [e.id, e])));
      }
    );
  }, [db, workoutId]);

  const exerciseOrder = useMemo(() => {
    const order: number[] = [];
    for (const s of sets) if (!order.includes(s.exercise_id)) order.push(s.exercise_id);
    for (const p of pending) if (!order.includes(p)) order.push(p);
    return order;
  }, [sets, pending]);

  async function onAddSet(exerciseId: number, weight: number, reps: number) {
    await addSet(db, workoutId, exerciseId, weight, reps);
    setSets(await listSets(db, workoutId));
  }

  async function onDeleteSet(setId: number) {
    await deleteSet(db, setId);
    setSets(await listSets(db, workoutId));
  }

  async function onFinish() {
    if (sets.length === 0) {
      await deleteWorkout(db, workoutId);
    } else {
      await finishWorkout(db, workoutId);
    }
    router.back();
  }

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

  const isActive = workout.ended_at === null;
  const volume = sets.reduce((sum, s) => sum + s.weight * s.reps, 0);

  return (
    <Screen>
      <Stack.Screen options={{ title: isActive ? 'Aktives Training' : 'Training' }} />
      <Label secondary size={14}>
        {formatDateTime(workout.started_at)} · {sets.length} Sätze · {formatNumber(volume)} kg Volumen
      </Label>

      {exerciseOrder.map((exerciseId) => {
        const exercise = exercises.get(exerciseId);
        if (!exercise) return null;
        return (
          <ExerciseBlock
            key={exerciseId}
            exercise={exercise}
            workoutId={workoutId}
            sets={sets.filter((s) => s.exercise_id === exerciseId)}
            onAdd={(w, r) => onAddSet(exerciseId, w, r)}
            onDelete={onDeleteSet}
          />
        );
      })}

      <Button title="＋ Übung hinzufügen" variant="secondary" onPress={() => setPickerOpen(true)} />
      {isActive ? <Button title="Training beenden" onPress={onFinish} /> : null}
      <Button title="Training löschen" variant="danger" onPress={onDelete} />

      <ExercisePicker
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(e) => {
          setExercises((prev) => new Map(prev).set(e.id, e));
          setPending((prev) => [...prev, e.id]);
          setPickerOpen(false);
        }}
      />
    </Screen>
  );
}

function ExerciseBlock({
  exercise,
  workoutId,
  sets,
  onAdd,
  onDelete,
}: {
  exercise: Exercise;
  workoutId: number;
  sets: WorkoutSet[];
  onAdd: (weight: number, reps: number) => Promise<void>;
  onDelete: (setId: number) => Promise<void>;
}) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [previous, setPrevious] = useState<WorkoutSet[]>([]);
  // Start with the last set of this workout; after logging, the inputs keep
  // the just-logged values as the suggestion for the next set.
  const [weight, setWeight] = useState(() =>
    sets.length ? String(sets[sets.length - 1].weight).replace('.', ',') : ''
  );
  const [reps, setReps] = useState(() => (sets.length ? String(sets[sets.length - 1].reps) : ''));

  useEffect(() => {
    getPreviousSets(db, exercise.id, workoutId).then((prev) => {
      setPrevious(prev);
      // Prefill with the first set from last time, so logging is one tap.
      // Only if nothing is filled in yet (sets of this workout take precedence).
      if (prev.length > 0) {
        setWeight((cur) => cur || String(prev[0].weight).replace('.', ','));
        setReps((cur) => cur || String(prev[0].reps));
      }
    });
  }, [db, exercise.id, workoutId]);

  const w = parseDecimal(weight);
  const r = parseInt(reps, 10);
  const valid = Number.isFinite(w) && w >= 0 && Number.isFinite(r) && r > 0;

  function confirmDelete(setId: number) {
    Alert.alert('Satz löschen?', undefined, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: () => onDelete(setId) },
    ]);
  }

  return (
    <Card>
      <Label weight="700" size={18}>
        {exercise.name}
      </Label>
      {previous.length > 0 ? (
        <Label secondary size={13}>
          Letztes Mal: {previous.map((p) => `${formatNumber(p.weight, 2)}×${p.reps}`).join('  ')}
        </Label>
      ) : null}

      {sets.map((s, i) => (
        <View key={s.id}>
          <Divider />
          <Row onLongPress={() => confirmDelete(s.id)}>
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: theme.backgroundSelected,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Label size={13} weight="700">
                {i + 1}
              </Label>
            </View>
            <Label weight="600" style={{ flex: 1 }}>
              {formatNumber(s.weight, 2)} kg × {s.reps}
            </Label>
            <Label secondary size={13}>
              1RM ≈ {formatNumber(estimateOneRepMax(s.weight, s.reps), 1)} kg
            </Label>
          </Row>
        </View>
      ))}

      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-end' }}>
        <Field
          label="Gewicht (kg)"
          value={weight}
          onChangeText={setWeight}
          keyboardType="decimal-pad"
          placeholder="0"
          style={{ flex: 1 }}
        />
        <Field
          label="Wdh."
          value={reps}
          onChangeText={setReps}
          keyboardType="number-pad"
          placeholder="0"
          style={{ flex: 1 }}
        />
        <Button title="＋ Satz" disabled={!valid} onPress={() => onAdd(w, r)} />
      </View>
      {sets.length > 0 ? (
        <Label secondary size={12}>
          Lange drücken, um einen Satz zu löschen.
        </Label>
      ) : null}
    </Card>
  );
}
