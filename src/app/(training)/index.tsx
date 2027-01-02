import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { StopwatchCard, useStopwatch } from '@/components/stopwatch';
import { Card, Divider, Label, Row, Screen, SectionTitle } from '@/components/ui';
import { WorkoutEditor } from '@/components/workout-editor';
import { Spacing } from '@/constants/theme';
import { getSetting, setSetting } from '@/db/settings';
import { getWorkoutForDay, listWorkouts } from '@/db/training';
import { useFocusData } from '@/hooks/use-focus-data';
import { formatDateTime, formatNumber, toDayKey } from '@/lib/format';

const AUTO_RESTART_KEY = 'stopwatch.autoRestart';

export default function TrainingToday() {
  const db = useSQLiteContext();
  const stopwatch = useStopwatch();
  const [autoRestartOverride, setAutoRestartOverride] = useState<boolean | null>(null);

  const { data } = useFocusData(
    useCallback(async () => {
      const day = toDayKey(new Date());
      const [today, workouts, autoRestart] = await Promise.all([
        getWorkoutForDay(db, day),
        listWorkouts(db, 30),
        getSetting(db, AUTO_RESTART_KEY, true),
      ]);
      const history = workouts.filter((w) => toDayKey(new Date(w.started_at)) !== day);
      return { day, todayId: today?.id ?? null, history, autoRestart };
    }, [db])
  );

  const autoRestart = autoRestartOverride ?? data?.autoRestart ?? true;

  function onAutoRestartChange(value: boolean) {
    setAutoRestartOverride(value);
    setSetting(db, AUTO_RESTART_KEY, value);
  }

  if (!data) return <Screen />;

  return (
    <Screen>
      <StopwatchCard
        stopwatch={stopwatch}
        autoRestart={autoRestart}
        onAutoRestartChange={onAutoRestartChange}
      />

      <SectionTitle>Heute</SectionTitle>
      {/* Remounts at midnight so a new day starts a new workout. */}
      <WorkoutEditor
        key={data.day}
        initialWorkoutId={data.todayId}
        onSetLogged={autoRestart ? stopwatch.restart : undefined}
      />

      {data.history.length > 0 ? (
        <>
          <SectionTitle>Letzte Trainings</SectionTitle>
          <Card style={{ paddingVertical: Spacing.one }}>
            {data.history.map((w, i) => (
              <View key={w.id}>
                {i > 0 ? <Divider /> : null}
                <Row
                  onPress={() =>
                    router.push({ pathname: '/workout/[id]', params: { id: String(w.id) } })
                  }>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Label weight="600">{formatDateTime(w.started_at)}</Label>
                    <Label secondary size={14} numberOfLines={2}>
                      {w.exercise_names ?? 'Keine Übungen'}
                    </Label>
                    <Label secondary size={13}>
                      {w.set_count} Sätze · {formatNumber(w.volume)} kg Volumen
                    </Label>
                  </View>
                  <Label secondary>›</Label>
                </Row>
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
