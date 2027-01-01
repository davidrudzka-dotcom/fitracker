import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { Alert, View } from 'react-native';

import { Button, Card, Divider, EmptyState, Label, Row, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { deleteWorkout, listWorkouts, startWorkout } from '@/db/training';
import { useFocusData } from '@/hooks/use-focus-data';
import { formatDateTime, formatNumber } from '@/lib/format';

function durationMinutes(start: string, end: string | null) {
  if (!end) return null;
  return Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
}

export default function TrainingHome() {
  const db = useSQLiteContext();
  const { data: workouts, reload } = useFocusData(useCallback(() => listWorkouts(db), [db]));

  const active = workouts?.find((w) => w.ended_at === null);
  const history = workouts?.filter((w) => w.ended_at !== null) ?? [];

  async function onStart() {
    const id = await startWorkout(db);
    router.push({ pathname: '/workout/[id]', params: { id: String(id) } });
  }

  function onDelete(id: number) {
    Alert.alert('Training löschen?', 'Alle Sätze dieses Trainings werden gelöscht.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: async () => {
          await deleteWorkout(db, id);
          await reload();
        },
      },
    ]);
  }

  return (
    <Screen>
      {active ? (
        <Card>
          <Label weight="700" size={18}>
            Training läuft
          </Label>
          <Label secondary size={14}>
            Gestartet {formatDateTime(active.started_at)} · {active.set_count} Sätze
          </Label>
          <Button
            title="Weiter trainieren"
            onPress={() =>
              router.push({ pathname: '/workout/[id]', params: { id: String(active.id) } })
            }
          />
        </Card>
      ) : (
        <Button title="Training starten" onPress={onStart} />
      )}

      <SectionTitle>Verlauf</SectionTitle>
      {workouts && history.length === 0 ? (
        <EmptyState
          title="Noch keine Trainings"
          text="Starte dein erstes Training. Abgeschlossene Einheiten erscheinen hier."
        />
      ) : null}
      {history.length > 0 ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          {history.map((w, i) => {
            const minutes = durationMinutes(w.started_at, w.ended_at);
            return (
              <View key={w.id}>
                {i > 0 ? <Divider /> : null}
                <Row
                  onPress={() =>
                    router.push({ pathname: '/workout/[id]', params: { id: String(w.id) } })
                  }
                  onLongPress={() => onDelete(w.id)}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Label weight="600">{formatDateTime(w.started_at)}</Label>
                    <Label secondary size={14} style={{}}>
                      {w.exercise_names ?? 'Keine Übungen'}
                    </Label>
                    <Label secondary size={13}>
                      {w.set_count} Sätze · {formatNumber(w.volume)} kg Volumen
                      {minutes !== null ? ` · ${minutes} min` : ''}
                    </Label>
                  </View>
                  <Label secondary>›</Label>
                </Row>
              </View>
            );
          })}
        </Card>
      ) : null}
      {history.length > 0 ? (
        <Label secondary size={12} style={{ textAlign: 'center' }}>
          Lange drücken, um ein Training zu löschen.
        </Label>
      ) : null}
    </Screen>
  );
}
