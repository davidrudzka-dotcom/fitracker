import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Button, Card, Divider, Field, Label, Row, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { searchLocalFoods, type Food, type NewFood } from '@/db/nutrition';
import { formatNumber } from '@/lib/format';
import { searchFoods } from '@/lib/open-food-facts';

type Params = { day: string; meal: string };

function FoodRow({ food, onPress }: { food: NewFood; onPress: () => void }) {
  return (
    <Row onPress={onPress}>
      <View style={{ flex: 1 }}>
        <Label numberOfLines={1}>{food.name}</Label>
        <Label secondary size={13} numberOfLines={1}>
          {food.brand ? `${food.brand} · ` : ''}
          {formatNumber(food.kcal)} kcal · E {formatNumber(food.protein, 1)} g / 100 g
        </Label>
      </View>
      <Label secondary>›</Label>
    </Row>
  );
}

export default function FoodSearch() {
  const { day, meal } = useLocalSearchParams<Params>();
  const db = useSQLiteContext();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<Food[]>([]);
  const [online, setOnline] = useState<NewFood[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    searchLocalFoods(db, query).then(setRecent);
  }, [db, query]);

  // Debounced online search; cancels the previous request when typing on.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        setOnline(await searchFoods(q, controller.signal));
      } catch {
        if (!controller.signal.aborted) setError('Online-Suche nicht erreichbar.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Online results only count while the query is long enough to search.
  const searching = query.trim().length >= 3;

  function openLocal(food: Food) {
    router.push({ pathname: '/add-food', params: { day, meal, foodId: String(food.id) } });
  }

  function openOnline(food: NewFood) {
    router.push({ pathname: '/add-food', params: { day, meal, food: JSON.stringify(food) } });
  }

  return (
    <Screen>
      <Label secondary size={14}>
        Hinzufügen zu: {meal}
      </Label>
      <Field
        placeholder="z. B. Haferflocken, Skyr, Banane"
        value={query}
        onChangeText={setQuery}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
      />
      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        <Button
          title="Barcode scannen"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/scan', params: { day, meal } })}
        />
        <Button
          title="Manuell"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/add-food', params: { day, meal, manual: '1' } })}
        />
      </View>

      {recent.length > 0 ? (
        <>
          <SectionTitle>Zuletzt verwendet</SectionTitle>
          <Card style={{ paddingVertical: Spacing.one }}>
            {recent.map((f, i) => (
              <View key={f.id}>
                {i > 0 ? <Divider /> : null}
                <FoodRow food={f} onPress={() => openLocal(f)} />
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {searching ? (
        <SectionTitle right={loading ? <ActivityIndicator /> : null}>Open Food Facts</SectionTitle>
      ) : null}
      {searching && error ? <Label secondary>{error}</Label> : null}
      {searching && !loading && !error && online.length === 0 ? (
        <Label secondary>Keine Treffer. Versuch einen anderen Begriff oder trag es manuell ein.</Label>
      ) : null}
      {searching && online.length > 0 ? (
        <Card style={{ paddingVertical: Spacing.one }}>
          {online.map((f, i) => (
            <View key={`${f.barcode ?? f.name}-${i}`}>
              {i > 0 ? <Divider /> : null}
              <FoodRow food={f} onPress={() => openOnline(f)} />
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
