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
  updateExercise,
  type Exercise,
  type ExerciseProgressPoint,
} from '@/db/training';
import { useFocusData } from '@/hooks/use-focus-data';
import { useTheme } from '@/hooks/use-theme';
import {
  formatSeconds,
  KIND_INFO,
  parseKind,
  type ExerciseKind,
} from '@/lib/exercises';
import { formatDateTime, formatNumber, formatShortDate } from '@/lib/format';
import { parseMuscles } from '@/lib/muscles';

type Metric = { key: keyof ExerciseProgressPoint; label: string; unit: string };

const METRICS: Record<ExerciseKind, Metric[]> = {
  weight: [
    { key: 'best_e1rm', label: 'Geschätztes 1RM', unit: 'kg' },
    { key: 'best_weight', label: 'Höchstes Gewicht', unit: 'kg' },
    { key: 'volume', label: 'Volumen', unit: 'kg' },
  ],
  bodyweight: [
    { key: 'best_reps', label: 'Meiste Wdh.', unit: 'Wdh.' },
    { key: 'total_reps', label: 'Wdh. gesamt', unit: 'Wdh.' },
    { key: 'best_weight', label: 'Zusatzgewicht', unit: 'kg' },
  ],
  time: [
    { key: 'best_seconds', label: 'Längste Dauer', unit: 's' },
    { key: 'total_seconds', label: 'Gesamtdauer', unit: 's' },
    { key: 'best_weight', label: 'Zusatzgewicht', unit: 'kg' },
  ],
};

/** One workout of this exercise in a line, e.g. "80 kg · 1RM ≈ 93". */
function describePoint(kind: ExerciseKind, p: ExerciseProgressPoint): string {
  const extra = p.best_weight > 0 ? ` · +${formatNumber(p.best_weight, 2)} kg` : '';
  if (kind === 'time') {
    return `max. ${formatSeconds(p.best_seconds)} · gesamt ${formatSeconds(p.total_seconds)}${extra}`;
  }
  if (kind === 'bodyweight') return `max. ${p.best_reps} Wdh. · gesamt ${p.total_reps}${extra}`;
  return `${formatNumber(p.best_weight, 2)} kg · 1RM ≈ ${formatNumber(p.best_e1rm, 1)}`;
}

export default function ExerciseProgress() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const theme = useTheme();
  const [metricIndex, setMetricIndex] = useState(0);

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
  const kind = parseKind(exercise?.kind);
  const metrics = METRICS[kind];
  const metric = metrics[Math.min(metricIndex, metrics.length - 1)];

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
            {metrics.map((m, i) => (
              <Chip
                key={m.key}
                label={m.label}
                selected={m.key === metric.key}
                onPress={() => setMetricIndex(i)}
              />
            ))}
          </View>

          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Stat label="Aktuell" value={formatNumber(last, 1)} unit={metric.unit} />
              <Stat label="Bestwert" value={formatNumber(best, 1)} unit={metric.unit} />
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
                    {describePoint(kind, p)}
                  </Label>
                </Row>
              </View>
            ))}
          </Card>
          {kind === 'weight' ? (
            <Label secondary size={12}>
              1RM geschätzt nach Epley: Gewicht × (1 + Wdh. / 30).
            </Label>
          ) : null}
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
  const kind = parseKind(exercise.kind);
  const fill = useSelectionFill(selection);

  async function save(value: MuscleSelection, newKind: ExerciseKind) {
    await updateExercise(db, exercise.id, { ...value, kind: newKind });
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
        {'\n'}Erfasst als: {KIND_INFO[kind].label}
      </Label>
      <MuscleEditor
        key={editing ? 'open' : 'closed'}
        visible={editing}
        title={exercise.name}
        initial={selection}
        initialKind={kind}
        onClose={() => setEditing(false)}
        onSave={save}
      />
    </Card>
  );
}
