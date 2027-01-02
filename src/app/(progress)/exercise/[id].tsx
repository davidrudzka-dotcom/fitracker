import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { BodyMap } from '@/components/body-map';
import { LineChart } from '@/components/charts';
import {
  describeSelection,
  MuscleEditor,
  SelectionLegend,
  useSelectionFill,
  type MuscleSelection,
} from '@/components/muscle-selector';
import {
  Button,
  Card,
  Chip,
  Divider,
  EmptyState,
  Label,
  Row,
  Screen,
  SectionTitle,
  Stat,
} from '@/components/ui';
import { Icons } from '@/constants/icons';
import { Spacing } from '@/constants/theme';
import {
  getExercise,
  getExerciseProgress,
  updateExerciseMuscles,
  type Exercise,
  type ExerciseProgressPoint,
} from '@/db/training';
import { useFocusData } from '@/hooks/use-focus-data';
import { useTheme } from '@/hooks/use-theme';
import { formatDateTime, formatNumber, formatShortDate } from '@/lib/format';
import { parseMuscles } from '@/lib/muscles';

const METRICS: { key: keyof ExerciseProgressPoint; label: string; unit: string }[] = [
  { key: 'best_e1rm', label: 'Geschätztes 1RM', unit: ' kg' },
  { key: 'best_weight', label: 'Höchstes Gewicht', unit: ' kg' },
  { key: 'volume', label: 'Volumen', unit: ' kg' },
];

export default function ExerciseProgress() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const theme = useTheme();
  const [metric, setMetric] = useState(METRICS[0]);

  const { data, reload } = useFocusData(useCallback(async () => {
    const exerciseId = Number(id);
    const [exercise, points] = await Promise.all([
      getExercise(db, exerciseId),
      getExerciseProgress(db, exerciseId),
    ]);
    return { exercise, points };
  }, [db, id]));

  if (!data) return <Screen />;
  const { exercise, points } = data;

  const values = points.map((p) => Number(p[metric.key]));
  const first = values[0] ?? 0;
  const last = values[values.length - 1] ?? 0;
  const best = Math.max(0, ...values);
  const change = first > 0 ? ((last - first) / first) * 100 : 0;

  return (
    <Screen>
      <Stack.Screen options={{ title: exercise?.name ?? 'Übung' }} />
      {exercise ? <ExerciseMuscles exercise={exercise} onChanged={reload} /> : null}

      {points.length === 0 ? (
        <EmptyState
          icon={Icons.dumbbell}
          title="Keine Sätze"
          text="Für diese Übung wurden noch keine Sätze geloggt."
        />
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
            {METRICS.map((m) => (
              <Chip
                key={m.key}
                label={m.label}
                selected={m.key === metric.key}
                onPress={() => setMetric(m)}
              />
            ))}
          </View>

          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Stat label="Aktuell" value={formatNumber(last, 1)} unit={metric.unit.trim()} />
              <Stat label="Bestwert" value={formatNumber(best, 1)} unit={metric.unit.trim()} />
              {points.length > 1 ? (
                <Stat
                  label="Seit Start"
                  value={`${change >= 0 ? '+' : ''}${formatNumber(change, 1)}`}
                  unit="%"
                  color={change >= 0 ? theme.success : theme.danger}
                />
              ) : null}
            </View>
            <LineChart
              points={points.map((p) => ({
                label: formatShortDate(p.started_at),
                value: Number(p[metric.key]),
              }))}
              color={theme.tint}
            />
          </Card>

          <SectionTitle>Einheiten</SectionTitle>
          <Card style={{ paddingVertical: 6 }}>
            {[...points].reverse().map((p, i) => (
              <View key={p.workout_id}>
                {i > 0 ? <Divider /> : null}
                <Row>
                  <Label weight="600" style={{ flex: 1 }}>
                    {formatDateTime(p.started_at)}
                  </Label>
                  <Label secondary size={13} rounded>
                    {formatNumber(p.best_weight, 2)} kg · 1RM ≈ {formatNumber(p.best_e1rm, 1)}
                  </Label>
                </Row>
              </View>
            ))}
          </Card>
          <Label secondary size={12}>
            1RM geschätzt nach Epley: Gewicht × (1 + Wdh. / 30).
          </Label>
        </>
      )}
    </Screen>
  );
}

/** Which muscles the exercise trains, on the body map, with an editor. */
function ExerciseMuscles({ exercise, onChanged }: { exercise: Exercise; onChanged: () => void }) {
  const db = useSQLiteContext();
  const [editing, setEditing] = useState(false);
  const selection: MuscleSelection = {
    primary: parseMuscles(exercise.primary_muscles),
    secondary: parseMuscles(exercise.secondary_muscles),
  };
  const fill = useSelectionFill(selection);

  async function save(value: MuscleSelection) {
    await updateExerciseMuscles(db, exercise.id, value.primary, value.secondary);
    setEditing(false);
    onChanged();
  }

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Label weight="700" size={17} style={{ flex: 1 }}>
          Trainierte Muskeln
        </Label>
        <Button
          title="Anpassen"
          icon={Icons.edit}
          variant="neutral"
          size="small"
          onPress={() => setEditing(true)}
        />
      </View>
      <BodyMap compact fill={fill} />
      <SelectionLegend />
      <Label secondary size={13} style={{ textAlign: 'center' }}>
        {describeSelection(selection)}
      </Label>
      <MuscleEditor
        key={editing ? 'open' : 'closed'}
        visible={editing}
        title={exercise.name}
        initial={selection}
        onClose={() => setEditing(false)}
        onSave={save}
      />
    </Card>
  );
}
