import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';

import { MacroSummary } from '@/components/macro-summary';
import { Button, Card, Divider, Label, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import {
  createTemplateFromMeal,
  deleteEntry,
  getGoals,
  listEntries,
  MEALS,
  sumTotals,
  type Meal,
} from '@/db/nutrition';
import { useFocusData } from '@/hooks/use-focus-data';
import { addDays, formatDayLabel, formatNumber, toDayKey } from '@/lib/format';

export default function FoodDiary() {
  const db = useSQLiteContext();
  const [day, setDay] = useState(() => toDayKey(new Date()));

  const { data, reload } = useFocusData(useCallback(async () => {
    const [entries, goals] = await Promise.all([listEntries(db, day), getGoals(db)]);
    return { entries, goals };
  }, [db, day]));

  const isToday = day === toDayKey(new Date());

  function confirmDelete(id: number, name: string) {
    Alert.alert(`„${name}“ entfernen?`, undefined, [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Entfernen',
        style: 'destructive',
        onPress: async () => {
          await deleteEntry(db, id);
          await reload();
        },
      },
    ]);
  }

  function saveAsTemplate(meal: Meal) {
    Alert.prompt(
      'Als Vorlage speichern',
      'Unter welchem Namen? Du findest die Vorlage danach beim Hinzufügen.',
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Speichern',
          onPress: async (name?: string) => {
            const count = await createTemplateFromMeal(db, name?.trim() || meal, day, meal);
            Alert.alert('Vorlage gespeichert', `${count} Lebensmittel in „${name?.trim() || meal}“.`);
          },
        },
      ],
      'plain-text',
      `Mein ${meal}`
    );
  }

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button title="Ziele" variant="plain" onPress={() => router.push('/goals')} />
          ),
        }}
      />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Button title="‹" variant="secondary" onPress={() => setDay(addDays(day, -1))} />
        <Label weight="700" size={18}>
          {formatDayLabel(day)}
        </Label>
        <Button
          title="›"
          variant="secondary"
          disabled={isToday}
          onPress={() => setDay(addDays(day, 1))}
        />
      </View>

      {data ? <MacroSummary totals={sumTotals(data.entries)} goals={data.goals} /> : null}

      {MEALS.map((meal) => {
        const entries = data?.entries.filter((e) => e.meal === meal) ?? [];
        const kcal = sumTotals(entries).kcal;
        return (
          <Card key={meal}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Label weight="700" size={17}>
                {meal}
              </Label>
              <Label secondary size={14}>
                {formatNumber(kcal)} kcal
              </Label>
            </View>
            {entries.map((e) => (
              <View key={e.id}>
                <Divider />
                <Row onLongPress={() => confirmDelete(e.id, e.name)}>
                  <View style={{ flex: 1 }}>
                    <Label numberOfLines={1}>{e.name}</Label>
                    <Label secondary size={13}>
                      {formatNumber(e.grams)} g · E {formatNumber(e.protein)} · K{' '}
                      {formatNumber(e.carbs)} · F {formatNumber(e.fat)}
                    </Label>
                  </View>
                  <Label weight="600">{formatNumber(e.kcal)}</Label>
                </Row>
              </View>
            ))}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Button
                title="＋ Hinzufügen"
                variant="plain"
                style={{ paddingHorizontal: 0, minHeight: 36 }}
                onPress={() => router.push({ pathname: '/food-search', params: { day, meal } })}
              />
              {entries.length > 0 ? (
                <Button
                  title="Als Vorlage speichern"
                  variant="plain"
                  style={{ paddingHorizontal: 0, minHeight: 36 }}
                  onPress={() => saveAsTemplate(meal)}
                />
              ) : null}
            </View>
          </Card>
        );
      })}
      <Label secondary size={12} style={{ textAlign: 'center', marginTop: Spacing.one }}>
        Lange drücken, um einen Eintrag zu entfernen.
      </Label>
    </Screen>
  );
}
