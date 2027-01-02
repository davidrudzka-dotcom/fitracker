import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { BodyMap, StatusLegend, useMuscleColor } from '@/components/body-map';
import { BodyWeightCard } from '@/components/body-weight-card';
import { BarChart } from '@/components/charts';
import {
  Card,
  Chevron,
  Divider,
  EmptyState,
  IconBadge,
  IconButton,
  Label,
  ProgressBar,
  Row,
  Screen,
  SectionTitle,
  Stat,
} from '@/components/ui';
import { Icons } from '@/constants/icons';
import { MacroColors, Spacing } from '@/constants/theme';
import { listBodyWeights } from '@/db/body';
import { dailyTotals, getGoals } from '@/db/nutrition';
import { getMuscleSetsByWeek, listExerciseStats } from '@/db/training';
import { useFocusData } from '@/hooks/use-focus-data';
import { useTheme } from '@/hooks/use-theme';
import {
  addDays,
  formatNumber,
  formatShortDate,
  formatWeekLabel,
  fromDayKey,
  toDayKey,
} from '@/lib/format';
import { MUSCLES, SECONDARY_WEIGHT, THRESHOLDS, type MuscleId } from '@/lib/muscles';

const DAYS = 14;
const WEEKS = 12;

export default function ProgressScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const muscleColor = useMuscleColor();
  // 0 = this week, -1 = last week, ...
  const [weekOffset, setWeekOffset] = useState(0);

  const { data, reload } = useFocusData(
    useCallback(async () => {
      const today = toDayKey(new Date());
      const from = addDays(today, -(DAYS - 1));
      const [totals, goals, exercises, muscleWeeks, bodyWeights] = await Promise.all([
        dailyTotals(db, from, today),
        getGoals(db),
        listExerciseStats(db),
        getMuscleSetsByWeek(db, WEEKS),
        listBodyWeights(db),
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
      return {
        series,
        goals,
        exercises,
        muscleWeeks,
        bodyWeights,
        avgKcal: avg('kcal'),
        avgProtein: avg('protein'),
        loggedDays: logged.length,
      };
    }, [db])
  );

  if (!data) return <Screen />;

  const label = (day: string) => formatShortDate(fromDayKey(day).toISOString());
  const weekKey = data.muscleWeeks.weeks[WEEKS - 1 + weekOffset];
  const counts = data.muscleWeeks.counts[weekKey] ?? {};
  const totalSets = data.muscleWeeks.totals[weekKey] ?? 0;
  const openMuscle = (m: MuscleId) =>
    router.push({ pathname: '/muscle/[id]', params: { id: m } });

  return (
    <Screen>
      <SectionTitle>Muskeln</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton
            icon={Icons.back}
            accessibilityLabel="Vorherige Woche"
            size={36}
            disabled={weekOffset <= -(WEEKS - 1)}
            onPress={() => setWeekOffset(weekOffset - 1)}
          />
          <View style={{ alignItems: 'center' }}>
            <Label weight="700">{formatWeekLabel(weekKey)}</Label>
            <Label secondary size={12} weight="600" rounded>
              {totalSets} {totalSets === 1 ? 'Satz' : 'Sätze'} trainiert
            </Label>
          </View>
          <IconButton
            icon={Icons.forward}
            accessibilityLabel="Nächste Woche"
            size={36}
            disabled={weekOffset >= 0}
            onPress={() => setWeekOffset(weekOffset + 1)}
          />
        </View>
        <BodyMap counts={counts} onPressMuscle={openMuscle} />
        <StatusLegend />
      </Card>

      <Card style={{ paddingVertical: 6 }}>
        {MUSCLES.map((m, i) => {
          const sets = counts[m.id] ?? 0;
          return (
            <View key={m.id}>
              {i > 0 ? <Divider inset={22} /> : null}
              <Row onPress={() => openMuscle(m.id)}>
                <View
                  style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: muscleColor(sets) }}
                />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Label weight="600">{m.label}</Label>
                    <Label weight="700" rounded secondary={sets === 0}>
                      {formatNumber(sets, 1)} {sets === 1 ? 'Satz' : 'Sätze'}
                    </Label>
                  </View>
                  <ProgressBar value={sets} max={THRESHOLDS.good * 2} color={muscleColor(sets)} />
                </View>
                <Chevron />
              </Row>
            </View>
          );
        })}
      </Card>
      <Label secondary size={12} style={{ paddingHorizontal: Spacing.one }}>
        Ein Satz zählt voll für die Hauptmuskeln der Übung und zu{' '}
        {formatNumber(SECONDARY_WEIGHT * 100)} % für mittrainierte Muskeln (z. B. Bankdrücken: Brust 1,
        Trizeps 0,5). Grün ab {THRESHOLDS.good} Sätzen pro Woche.
      </Label>

      <SectionTitle>Körpergewicht</SectionTitle>
      <BodyWeightCard entries={data.bodyWeights} onChange={reload} />

      <SectionTitle>Ernährung · letzte {DAYS} Tage</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Stat label="Ø Kalorien" value={formatNumber(data.avgKcal)} unit="kcal" />
          <Stat label="Ø Eiweiß" value={formatNumber(data.avgProtein)} unit="g" />
          <Stat label="Tage erfasst" value={String(data.loggedDays)} />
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
          icon={Icons.trend}
        />
      ) : (
        <Card style={{ paddingVertical: 6 }}>
          {data.exercises.map((e, i) => (
            <View key={e.id}>
              {i > 0 ? <Divider inset={48} /> : null}
              <Row
                onPress={() =>
                  router.push({ pathname: '/exercise/[id]', params: { id: String(e.id) } })
                }>
                <IconBadge icon={Icons.trend} />
                <View style={{ flex: 1 }}>
                  <Label weight="600">{e.name}</Label>
                  <Label secondary size={13}>
                    {e.workout_count}× trainiert · Bestes Gewicht {formatNumber(e.best_weight ?? 0, 2)} kg
                  </Label>
                </View>
                <Chevron />
              </Row>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}
