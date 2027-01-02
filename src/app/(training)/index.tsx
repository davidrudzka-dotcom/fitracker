import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { StopwatchCard, useStopwatch } from '@/components/stopwatch';
import {
  Card,
  Chevron,
  Divider,
  IconBadge,
  Label,
  Row,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { WorkoutEditor } from '@/components/workout-editor';
import { Icons } from '@/constants/icons';
import { getSetting, setSetting } from '@/db/settings';
import { getWorkoutForDay, listWorkouts } from '@/db/training';
import { useFocusData } from '@/hooks/use-focus-data';
import { formatDateTime, formatLongDate, formatNumber, toDayKey } from '@/lib/format';

const AUTO_LAP_KEY = 'stopwatch.autoRestart';

export default function TrainingToday() {
  const db = useSQLiteContext();
  const stopwatch = useStopwatch();
  const [autoLapOverride, setAutoLapOverride] = useState<boolean | null>(null);

  const { data } = useFocusData(
    useCallback(async () => {
      const day = toDayKey(new Date());
      const [today, workouts, autoLap] = await Promise.all([
        getWorkoutForDay(db, day),
        listWorkouts(db, 30),
        getSetting(db, AUTO_LAP_KEY, true),
      ]);
      const history = workouts.filter((w) => toDayKey(new Date(w.started_at)) !== day);
      return { day, todayId: today?.id ?? null, history, autoLap };
    }, [db])
  );

  const autoLap = autoLapOverride ?? data?.autoLap ?? true;

  function onAutoLapChange(value: boolean) {
    setAutoLapOverride(value);
    setSetting(db, AUTO_LAP_KEY, value);
  }

  if (!data) return <Screen />;

  return (
    <Screen>
      <Label
        secondary
        size={13}
        weight="700"
        style={{ textTransform: 'uppercase', letterSpacing: 0.8, paddingHorizontal: 4 }}>
        {formatLongDate(new Date())}
      </Label>

      <StopwatchCard stopwatch={stopwatch} autoLap={autoLap} onAutoLapChange={onAutoLapChange} />

      <SectionTitle>Heute</SectionTitle>
      {/* Remounts at midnight so a new day starts a new workout. */}
      <WorkoutEditor
        key={data.day}
        initialWorkoutId={data.todayId}
        onSetLogged={autoLap ? stopwatch.markSet : undefined}
      />

      {data.history.length > 0 ? (
        <>
          <SectionTitle>Letzte Trainings</SectionTitle>
          <Card style={{ paddingVertical: 6 }}>
            {data.history.map((w, i) => (
              <View key={w.id}>
                {i > 0 ? <Divider inset={48} /> : null}
                <Row
                  onPress={() =>
                    router.push({ pathname: '/workout/[id]', params: { id: String(w.id) } })
                  }>
                  <IconBadge icon={Icons.calendar} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Label weight="700">{formatDateTime(w.started_at)}</Label>
                    <Label secondary size={14} numberOfLines={1}>
                      {w.exercise_names ?? 'Keine Übungen'}
                    </Label>
                    <Label secondary size={13} rounded>
                      {w.set_count} Sätze · {formatNumber(w.volume)} kg
                    </Label>
                  </View>
                  <Chevron />
                </Row>
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
