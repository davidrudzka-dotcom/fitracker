import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Alert, View } from 'react-native';

import { ExercisePicker } from '@/components/exercise-picker';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  Field,
  IconBadge,
  Label,
  Row,
  Stat,
} from '@/components/ui';
import { Icons } from '@/constants/icons';
import { Radius, Spacing } from '@/constants/theme';
import {
  addSet,
  deleteSet,
  getPreviousSets,
  listExercises,
  listSets,
  startWorkout,
  type Exercise,
  type SetValues,
  type WorkoutSet,
} from '@/db/training';
import { useTheme } from '@/hooks/use-theme';
import { formatSet, parseKind, parseSeconds, type ExerciseKind } from '@/lib/exercises';
import { estimateOneRepMax, formatNumber, parseDecimal } from '@/lib/format';
import { muscleLabel, parseMuscles } from '@/lib/muscles';

const KIND_ICON = { weight: Icons.dumbbell, bodyweight: Icons.body, time: Icons.stopwatch };

type Props = {
  /** null: no workout yet today; it is created with the first logged set. */
  initialWorkoutId: number | null;
  onSetLogged?: () => void;
};

/** Exercises with their sets for one workout, plus adding exercises and sets. */
export function WorkoutEditor({ initialWorkoutId, onSetLogged }: Props) {
  const db = useSQLiteContext();
  const [workoutId, setWorkoutId] = useState(initialWorkoutId);
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [exercises, setExercises] = useState<Map<number, Exercise>>(new Map());
  // Exercises added in this session that have no set yet.
  const [pending, setPending] = useState<number[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    listExercises(db).then((ex) => setExercises(new Map(ex.map((e) => [e.id, e]))));
  }, [db]);

  useEffect(() => {
    if (workoutId === null) return;
    listSets(db, workoutId).then(setSets);
  }, [db, workoutId]);

  const exerciseOrder = useMemo(() => {
    const order: number[] = [];
    for (const s of sets) if (!order.includes(s.exercise_id)) order.push(s.exercise_id);
    for (const p of pending) if (!order.includes(p)) order.push(p);
    return order;
  }, [sets, pending]);

  async function onAddSet(exerciseId: number, values: SetValues) {
    let id = workoutId;
    if (id === null) {
      id = await startWorkout(db);
      setWorkoutId(id);
    }
    await addSet(db, id, exerciseId, values);
    setSets(await listSets(db, id));
    onSetLogged?.();
  }

  async function onDeleteSet(setId: number) {
    await deleteSet(db, setId);
    if (workoutId !== null) setSets(await listSets(db, workoutId));
  }

  // Volume only makes sense for weight × reps exercises.
  const volume = sets.reduce(
    (sum, s) => (exercises.get(s.exercise_id)?.kind === 'weight' ? sum + s.weight * s.reps : sum),
    0
  );

  return (
    <>
      {sets.length > 0 ? (
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Stat label="Übungen" value={String(exerciseOrder.length)} />
          <Stat label="Sätze" value={String(sets.length)} />
          <Stat label="Volumen" value={formatNumber(volume)} unit="kg" />
        </Card>
      ) : null}

      {exerciseOrder.length === 0 ? (
        <EmptyState
          icon={Icons.dumbbell}
          title="Noch keine Übungen"
          text="Füge eine Übung hinzu und trag deine Sätze ein. Alles wird automatisch gespeichert."
        />
      ) : null}

      {exerciseOrder.map((exerciseId) => {
        const exercise = exercises.get(exerciseId);
        if (!exercise) return null;
        return (
          <ExerciseBlock
            key={exerciseId}
            exercise={exercise}
            workoutId={workoutId}
            sets={sets.filter((s) => s.exercise_id === exerciseId)}
            onAdd={(values) => onAddSet(exerciseId, values)}
            onDelete={onDeleteSet}
          />
        );
      })}

      <Button
        title="Übung hinzufügen"
        icon={Icons.add}
        variant="secondary"
        onPress={() => setPickerOpen(true)}
      />

      <ExercisePicker
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(e) => {
          setExercises((prev) => new Map(prev).set(e.id, e));
          setPending((prev) => [...prev, e.id]);
          setPickerOpen(false);
        }}
      />
    </>
  );
}

/** Text for an input field: empty for 0 when the value is optional. */
function inputText(value: number, optional = false) {
  return optional && value === 0 ? '' : String(value).replace('.', ',');
}

function ExerciseBlock({
  exercise,
  workoutId,
  sets,
  onAdd,
  onDelete,
}: {
  exercise: Exercise;
  workoutId: number | null;
  sets: WorkoutSet[];
  onAdd: (values: SetValues) => Promise<void>;
  onDelete: (setId: number) => Promise<void>;
}) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const kind: ExerciseKind = parseKind(exercise.kind);
  const extraOptional = kind !== 'weight';
  const [previous, setPrevious] = useState<WorkoutSet[]>([]);
  // Start with the last set of this workout; after logging, the inputs keep
  // the just-logged values as the suggestion for the next set.
  const last = sets.length ? sets[sets.length - 1] : null;
  const [weight, setWeight] = useState(() => (last ? inputText(last.weight, extraOptional) : ''));
  const [reps, setReps] = useState(() => (last && last.reps > 0 ? String(last.reps) : ''));
  const [seconds, setSeconds] = useState(() =>
    last && last.seconds > 0 ? String(last.seconds) : ''
  );

  useEffect(() => {
    getPreviousSets(db, exercise.id, workoutId ?? -1).then((prev) => {
      setPrevious(prev);
      // Prefill with the first set from last time, so logging is one tap.
      if (prev.length > 0) {
        const p = prev[0];
        setWeight((cur) => cur || inputText(p.weight, extraOptional));
        setReps((cur) => cur || (p.reps > 0 ? String(p.reps) : ''));
        setSeconds((cur) => cur || (p.seconds > 0 ? String(p.seconds) : ''));
      }
    });
  }, [db, exercise.id, workoutId, extraOptional]);

  const w = extraOptional && weight.trim() === '' ? 0 : parseDecimal(weight);
  const r = parseInt(reps, 10);
  const sec = parseSeconds(seconds);
  const weightOk = Number.isFinite(w) && w >= 0;
  const valid =
    weightOk &&
    (kind === 'time' ? Number.isFinite(sec) && sec > 0 : Number.isFinite(r) && r > 0);
  const values: SetValues =
    kind === 'time' ? { weight: w, reps: 0, seconds: sec } : { weight: w, reps: r, seconds: 0 };

  const muscles = parseMuscles(exercise.primary_muscles).map(muscleLabel).join(', ');

  function confirmDelete(setId: number) {
    Alert.alert('Satz löschen?', undefined, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: () => onDelete(setId) },
    ]);
  }

  const extraField = (
    <Field
      label={kind === 'weight' ? 'Gewicht (kg)' : 'Zusatz (kg)'}
      value={weight}
      onChangeText={setWeight}
      keyboardType="decimal-pad"
      placeholder="0"
      style={{ flex: 1 }}
    />
  );
  const mainField =
    kind === 'time' ? (
      <Field
        label="Sekunden"
        value={seconds}
        onChangeText={setSeconds}
        keyboardType="numbers-and-punctuation"
        placeholder="z. B. 45"
        style={{ flex: 1 }}
      />
    ) : (
      <Field
        label="Wdh."
        value={reps}
        onChangeText={setReps}
        keyboardType="number-pad"
        placeholder="0"
        style={{ flex: 1 }}
      />
    );

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconBadge icon={KIND_ICON[kind]} size={40} />
        <View style={{ flex: 1 }}>
          <Label weight="600" size={18}>
            {exercise.name}
          </Label>
          {muscles ? (
            <Label secondary size={13}>
              {muscles}
            </Label>
          ) : null}
        </View>
      </View>

      {previous.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <Label secondary size={12} weight="600">
            Letztes Mal
          </Label>
          {previous.map((p) => (
            <View
              key={p.id}
              style={{
                backgroundColor: theme.backgroundSelected,
                borderRadius: Radius.pill,
                paddingHorizontal: 9,
                paddingVertical: 3,
              }}>
              <Label size={12} weight="600" rounded>
                {formatSet(kind, p)}
              </Label>
            </View>
          ))}
        </View>
      ) : null}

      {sets.length > 0 ? (
        <View>
          {sets.map((s, i) => (
            <View key={s.id}>
              {i > 0 ? <Divider inset={40} /> : null}
              <Row onLongPress={() => confirmDelete(s.id)} style={{ paddingVertical: 8 }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: theme.tintSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Label size={13} weight="600" rounded style={{ color: theme.tint }}>
                    {i + 1}
                  </Label>
                </View>
                <Label weight="600" size={17} rounded style={{ flex: 1 }}>
                  {formatSet(kind, s)}
                </Label>
                {kind === 'weight' ? (
                  <Label secondary size={13} rounded>
                    1RM {formatNumber(estimateOneRepMax(s.weight, s.reps), 1)}
                  </Label>
                ) : null}
              </Row>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-end' }}>
        {kind === 'weight' ? extraField : mainField}
        {kind === 'weight' ? mainField : extraField}
        <Button title="Satz" icon={Icons.add} disabled={!valid} onPress={() => onAdd(values)} />
      </View>
      {kind === 'time' ? (
        <Label secondary size={12}>
          Dauer in Sekunden oder als Minuten:Sekunden, z. B. 1:30.
        </Label>
      ) : null}
      {sets.length > 0 ? (
        <Label secondary size={12}>
          Lange drücken, um einen Satz zu löschen.
        </Label>
      ) : null}
    </Card>
  );
}
