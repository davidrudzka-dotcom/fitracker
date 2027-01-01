import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { LineChart } from '@/components/charts';
import { Card, Divider, EmptyState, Label, Row, Screen, SectionTitle } from '@/components/ui';
import { MacroColors, Spacing } from '@/constants/theme';
import { getExercise, getExerciseProgress, type ExerciseProgressPoint } from '@/db/training';
import { useFocusData } from '@/hooks/use-focus-data';
import { useTheme } from '@/hooks/use-theme';
import { formatDateTime, formatNumber, formatShortDate } from '@/lib/format';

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

  const { data } = useFocusData(useCallback(async () => {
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

      {points.length === 0 ? (
        <EmptyState title="Keine Sätze" text="Für diese Übung wurden noch keine Sätze geloggt." />
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: Spacing.one }}>
            {METRICS.map((m) => (
              <Pressable
                key={m.key}
                onPress={() => setMetric(m)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 10,
                  alignItems: 'center',
                  backgroundColor: m.key === metric.key ? theme.tint : theme.backgroundElement,
                }}>
                <Label
                  size={13}
                  weight="600"
                  style={{ color: m.key === metric.key ? theme.tintText : theme.text }}>
                  {m.label}
                </Label>
              </Pressable>
            ))}
          </View>

          <Card>
            <View style={{ flexDirection: 'row', gap: Spacing.four }}>
              <View>
                <Label secondary size={12}>
                  Aktuell
                </Label>
                <Label weight="800" size={22}>
                  {formatNumber(last, 1)}
                  {metric.unit}
                </Label>
              </View>
              <View>
                <Label secondary size={12}>
                  Bestwert
                </Label>
                <Label weight="800" size={22}>
                  {formatNumber(best, 1)}
                  {metric.unit}
                </Label>
              </View>
              {points.length > 1 ? (
                <View>
                  <Label secondary size={12}>
                    Seit Start
                  </Label>
                  <Label
                    weight="800"
                    size={22}
                    style={{ color: change >= 0 ? MacroColors.protein : theme.danger }}>
                    {change >= 0 ? '+' : ''}
                    {formatNumber(change, 1)} %
                  </Label>
                </View>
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
          <Card style={{ paddingVertical: Spacing.one }}>
            {[...points].reverse().map((p, i) => (
              <View key={p.workout_id}>
                {i > 0 ? <Divider /> : null}
                <Row>
                  <Label style={{ flex: 1 }}>{formatDateTime(p.started_at)}</Label>
                  <Label secondary size={13}>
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
