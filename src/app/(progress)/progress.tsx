import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { View } from 'react-native';

import { BarChart } from '@/components/charts';
import { Card, Divider, EmptyState, Label, Row, Screen, SectionTitle } from '@/components/ui';
import { MacroColors, Spacing } from '@/constants/theme';
import { dailyTotals, getGoals } from '@/db/nutrition';
import { listExerciseStats } from '@/db/training';
import { useFocusData } from '@/hooks/use-focus-data';
import { useTheme } from '@/hooks/use-theme';
import { addDays, formatNumber, formatShortDate, fromDayKey, toDayKey } from '@/lib/format';

const DAYS = 14;

export default function ProgressScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();

  const { data } = useFocusData(useCallback(async () => {
    const today = toDayKey(new Date());
    const from = addDays(today, -(DAYS - 1));
    const [totals, goals, exercises] = await Promise.all([
      dailyTotals(db, from, today),
      getGoals(db),
      listExerciseStats(db),
    ]);
    // One bar per day, including days without entries.
    const byDay = new Map(totals.map((t) => [t.day, t]));
    const days = Array.from({ length: DAYS }, (_, i) => addDays(from, i));
    const series = days.map((day) => ({
      day,
      kcal: byDay.get(day)?.kcal ?? 0,
      protein: byDay.get(day)?.protein ?? 0,
    }));
    const logged = series.filter((d) => d.kcal > 0);
    const avg = (key: 'kcal' | 'protein') =>
      logged.length ? logged.reduce((s, d) => s + d[key], 0) / logged.length : 0;
    return { series, goals, exercises, avgKcal: avg('kcal'), avgProtein: avg('protein'), loggedDays: logged.length };
  }, [db]));

  if (!data) return <Screen />;

  const label = (day: string) => formatShortDate(fromDayKey(day).toISOString());

  return (
    <Screen>
      <SectionTitle>Ernährung · letzte {DAYS} Tage</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', gap: Spacing.four }}>
          <View>
            <Label secondary size={12}>
              Ø Kalorien
            </Label>
            <Label weight="800" size={22}>
              {formatNumber(data.avgKcal)}
            </Label>
          </View>
          <View>
            <Label secondary size={12}>
              Ø Eiweiß
            </Label>
            <Label weight="800" size={22}>
              {formatNumber(data.avgProtein)} g
            </Label>
          </View>
          <View>
            <Label secondary size={12}>
              Tage erfasst
            </Label>
            <Label weight="800" size={22}>
              {data.loggedDays}
            </Label>
          </View>
        </View>
        <Label secondary size={13} style={{ marginTop: Spacing.two }}>
          Kalorien pro Tag (gestrichelt: Ziel {formatNumber(data.goals.kcal)})
        </Label>
        <BarChart
          bars={data.series.map((d) => ({ label: label(d.day), value: d.kcal }))}
          color={theme.tint}
          target={data.goals.kcal}
        />
        <Label secondary size={13}>
          Eiweiß pro Tag in g (gestrichelt: Ziel {formatNumber(data.goals.protein)})
        </Label>
        <BarChart
          bars={data.series.map((d) => ({ label: label(d.day), value: d.protein }))}
          color={MacroColors.protein}
          target={data.goals.protein}
          height={130}
        />
      </Card>

      <SectionTitle>Übungen</SectionTitle>
      {data.exercises.length === 0 ? (
        <EmptyState
          title="Noch keine Daten"
          text="Sobald du Sätze loggst, siehst du hier deine Entwicklung pro Übung."
        />
      ) : (
        <Card style={{ paddingVertical: Spacing.one }}>
          {data.exercises.map((e, i) => (
            <View key={e.id}>
              {i > 0 ? <Divider /> : null}
              <Row
                onPress={() =>
                  router.push({ pathname: '/exercise/[id]', params: { id: String(e.id) } })
                }>
                <View style={{ flex: 1 }}>
                  <Label weight="600">{e.name}</Label>
                  <Label secondary size={13}>
                    {e.workout_count}× trainiert · Bestes Gewicht {formatNumber(e.best_weight ?? 0, 2)} kg
                  </Label>
                </View>
                <Label secondary>›</Label>
              </Row>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}
