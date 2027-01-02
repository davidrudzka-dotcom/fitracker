import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { View } from 'react-native';

import { BodyMap, useMuscleColor } from '@/components/body-map';
import { BarChart } from '@/components/charts';
import {
  Card,
  Chevron,
  Divider,
  IconBadge,
  Label,
  Row,
  Screen,
  SectionTitle,
  Stat,
} from '@/components/ui';
import { Icons } from '@/constants/icons';
import { Spacing } from '@/constants/theme';
import { getMuscleSetsByWeek, listExercisesForMuscle, type Exercise } from '@/db/training';
import { useFocusData } from '@/hooks/use-focus-data';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber, fromDayKey, isoWeekNumber } from '@/lib/format';
import { MUSCLES, muscleStatus, STATUS_LABELS, THRESHOLDS, type MuscleId } from '@/lib/muscles';

const WEEKS = 8;

export default function MuscleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const muscle = MUSCLES.find((m) => m.id === id);
  const muscleId = (muscle?.id ?? 'chest') as MuscleId;
  const db = useSQLiteContext();
  const muscleColor = useMuscleColor();
  const theme = useTheme();

  const { data } = useFocusData(
    useCallback(async () => {
      const [weeks, exercises] = await Promise.all([
        getMuscleSetsByWeek(db, WEEKS),
        listExercisesForMuscle(db, muscleId),
      ]);
      const series = weeks.weeks.map((w) => ({ week: w, sets: weeks.counts[w][muscleId] ?? 0 }));
      return { series, exercises };
    }, [db, muscleId])
  );

  if (!data || !muscle) return <Screen />;

  const thisWeek = data.series[data.series.length - 1].sets;
  const lastWeek = data.series[data.series.length - 2].sets;
  const average = data.series.slice(0, -1).reduce((s, w) => s + w.sets, 0) / (WEEKS - 1);

  return (
    <Screen>
      <Stack.Screen options={{ title: muscle.label }} />

      <Card>
        <BodyMap
          compact
          fill={(m) => (m === muscleId ? (thisWeek > 0 ? muscleColor(thisWeek) : theme.tint) : undefined)}
        />
        <Label secondary size={13} style={{ textAlign: 'center' }}>
          {muscle.hint}
        </Label>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Stat
            label="Diese Woche"
            value={formatNumber(thisWeek, 1)}
            color={thisWeek > 0 ? muscleColor(thisWeek) : undefined}
          />
          <Stat label="Letzte Woche" value={formatNumber(lastWeek, 1)} />
          <Stat label={`Ø ${WEEKS - 1} Wochen`} value={formatNumber(average, 1)} />
        </View>
        <Label secondary size={13}>
          Status: {STATUS_LABELS[muscleStatus(thisWeek)]}
        </Label>
        <Label secondary size={13} style={{ marginTop: Spacing.two }}>
          Sätze pro Woche (gestrichelt: Ziel {THRESHOLDS.good})
        </Label>
        <BarChart
          bars={data.series.map((w) => ({
            label: `KW ${isoWeekNumber(fromDayKey(w.week))}`,
            value: w.sets,
          }))}
          color={muscleColor(Math.max(thisWeek, THRESHOLDS.good))}
          target={THRESHOLDS.good}
        />
      </Card>

      <ExerciseList title="Hauptmuskel bei" items={data.exercises.primary} />
      <ExerciseList title="Mittrainiert bei" items={data.exercises.secondary} />
    </Screen>
  );
}

function ExerciseList({ title, items }: { title: string; items: Exercise[] }) {
  if (items.length === 0) return null;
  return (
    <>
      <SectionTitle>{title}</SectionTitle>
      <Card style={{ paddingVertical: 6 }}>
        {items.map((e, i) => (
          <View key={e.id}>
            {i > 0 ? <Divider inset={48} /> : null}
            <Row
              onPress={() =>
                router.push({ pathname: '/exercise/[id]', params: { id: String(e.id) } })
              }>
              <IconBadge icon={Icons.dumbbell} />
              <Label weight="600" style={{ flex: 1 }}>
                {e.name}
              </Label>
              <Chevron />
            </Row>
          </View>
        ))}
      </Card>
    </>
  );
}
