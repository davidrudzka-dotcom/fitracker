import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';

import { MacroSummary } from '@/components/macro-summary';
import {
  Button,
  Card,
  Divider,
  Icon,
  IconBadge,
  IconButton,
  Label,
  Row,
  Screen,
} from '@/components/ui';
import { Icons, type IconName } from '@/constants/icons';
import { MacroColors, Spacing } from '@/constants/theme';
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
import { useTheme } from '@/hooks/use-theme';
import { addDays, formatDayLabel, formatNumber, fromDayKey, toDayKey } from '@/lib/format';

const MEAL_ICON: Record<Meal, IconName> = {
  Frühstück: Icons.breakfast,
  Mittagessen: Icons.lunch,
  Abendessen: Icons.dinner,
  Snacks: Icons.snack,
};

export default function FoodDiary() {
  const db = useSQLiteContext();
  const theme = useTheme();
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
            <Button
              title="Ziele"
              icon={Icons.target}
              variant="plain"
              size="small"
              onPress={() => router.push('/goals')}
            />
          ),
        }}
      />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton
          icon={Icons.back}
          accessibilityLabel="Vorheriger Tag"
          onPress={() => setDay(addDays(day, -1))}
        />
        <View style={{ alignItems: 'center' }}>
          <Label weight="700" size={17}>
            {formatDayLabel(day)}
          </Label>
          <Label secondary size={12} weight="600">
            {fromDayKey(day).toLocaleDateString('de-DE', { weekday: 'long' })}
          </Label>
        </View>
        <IconButton
          icon={Icons.forward}
          accessibilityLabel="Nächster Tag"
          disabled={isToday}
          onPress={() => setDay(addDays(day, 1))}
        />
      </View>

      {data ? <MacroSummary totals={sumTotals(data.entries)} goals={data.goals} /> : null}

      {MEALS.map((meal) => {
        const entries = data?.entries.filter((e) => e.meal === meal) ?? [];
        const kcal = sumTotals(entries).kcal;
        return (
          <Card key={meal} style={{ paddingVertical: 6, gap: 0 }}>
            <Row>
              <IconBadge icon={MEAL_ICON[meal]} size={30} />
              <Label weight="600" size={17} style={{ flex: 1 }}>
                {meal}
              </Label>
              <Label weight="600" size={15} rounded secondary={kcal === 0}>
                {formatNumber(kcal)}
                <Label secondary size={12}>
                  {' '}
                  kcal
                </Label>
              </Label>
            </Row>
            {entries.length > 0 ? (
              <View>
                {entries.map((e) => (
                  <View key={e.id}>
                    <Divider inset={42} />
                    <Row
                      onLongPress={() => confirmDelete(e.id, e.name)}
                      style={{ paddingVertical: 8, paddingLeft: 42 }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Label numberOfLines={1}>{e.name}</Label>
                        <Label secondary size={12} rounded>
                          {formatNumber(e.grams)} g ·{' '}
                          <Label size={12} rounded style={{ color: MacroColors.protein }}>
                            E {formatNumber(e.protein)}
                          </Label>{' '}
                          ·{' '}
                          <Label size={12} rounded style={{ color: MacroColors.carbs }}>
                            K {formatNumber(e.carbs)}
                          </Label>{' '}
                          ·{' '}
                          <Label size={12} rounded style={{ color: MacroColors.fat }}>
                            F {formatNumber(e.fat)}
                          </Label>
                        </Label>
                      </View>
                      <Label weight="500" rounded>
                        {formatNumber(e.kcal)}
                      </Label>
                    </Row>
                  </View>
                ))}
              </View>
            ) : null}
            <Divider inset={42} />
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Row
                onPress={() => router.push({ pathname: '/food-search', params: { day, meal } })}
                style={{ flex: 1, paddingLeft: 42, gap: 6 }}>
                <Icon icon={Icons.add} size={15} color={theme.tint} />
                <Label size={16} style={{ color: theme.tint }}>
                  Hinzufügen
                </Label>
              </Row>
              {entries.length > 0 ? (
                <Row onPress={() => saveAsTemplate(meal)} style={{ gap: 6 }}>
                  <Icon icon={Icons.bookmark} size={13} color={theme.textSecondary} />
                  <Label secondary size={15}>
                    Als Vorlage
                  </Label>
                </Row>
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
