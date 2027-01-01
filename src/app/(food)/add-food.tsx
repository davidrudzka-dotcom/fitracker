import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Button, Card, Field, Label, Screen } from '@/components/ui';
import { MacroColors, Spacing } from '@/constants/theme';
import {
  addEntry,
  getFood,
  MEALS,
  saveFood,
  type Food,
  type Meal,
  type NewFood,
} from '@/db/nutrition';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber, parseDecimal } from '@/lib/format';

type Params = {
  day: string;
  meal: string;
  foodId?: string;
  food?: string;
  manual?: string;
  barcode?: string;
};

const EMPTY_FORM = { name: '', brand: '', kcal: '', protein: '', carbs: '', fat: '' };

export default function AddFood() {
  const params = useLocalSearchParams<Params>();
  const db = useSQLiteContext();
  const theme = useTheme();

  const isManual = params.manual === '1';
  // A food from the online search arrives as JSON; a known one is loaded by id.
  const passedFood = useMemo(
    () => (params.food ? (JSON.parse(params.food) as NewFood) : null),
    [params.food]
  );
  const [storedFood, setStoredFood] = useState<Food | null>(null);
  const food: NewFood | null = storedFood ?? passedFood;
  const savedId = storedFood?.id ?? null;
  const [form, setForm] = useState(EMPTY_FORM);
  const [grams, setGrams] = useState('100');
  const [meal, setMeal] = useState<Meal>(
    (MEALS as readonly string[]).includes(params.meal) ? (params.meal as Meal) : 'Snacks'
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (params.foodId) getFood(db, Number(params.foodId)).then(setStoredFood);
  }, [db, params.foodId]);

  // In manual mode the food is built from the form.
  const manualFood: NewFood | null = isManual
    ? (() => {
        const kcal = parseDecimal(form.kcal);
        if (!form.name.trim() || !Number.isFinite(kcal)) return null;
        const num = (v: string) => (Number.isFinite(parseDecimal(v)) ? parseDecimal(v) : 0);
        return {
          name: form.name.trim(),
          brand: form.brand.trim() || null,
          barcode: params.barcode ?? null,
          kcal,
          protein: num(form.protein),
          carbs: num(form.carbs),
          fat: num(form.fat),
        };
      })()
    : null;

  const current = isManual ? manualFood : food;
  const g = parseDecimal(grams);
  const factor = Number.isFinite(g) ? g / 100 : 0;

  async function onSave() {
    if (!current || !(g > 0)) return;
    setSaving(true);
    try {
      const id = savedId ?? (await saveFood(db, current));
      await addEntry(db, params.day, meal, id, g);
      router.dismissTo('/food');
    } catch (e) {
      Alert.alert('Speichern fehlgeschlagen', String(e));
      setSaving(false);
    }
  }

  const setField = (key: keyof typeof EMPTY_FORM) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Screen>
      {isManual ? (
        <Card>
          <Label weight="700">Lebensmittel (Werte pro 100 g)</Label>
          <Field label="Name" value={form.name} onChangeText={setField('name')} />
          <Field label="Marke (optional)" value={form.brand} onChangeText={setField('brand')} />
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <Field
              label="kcal"
              value={form.kcal}
              onChangeText={setField('kcal')}
              keyboardType="decimal-pad"
              style={{ flex: 1 }}
            />
            <Field
              label="Eiweiß (g)"
              value={form.protein}
              onChangeText={setField('protein')}
              keyboardType="decimal-pad"
              style={{ flex: 1 }}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <Field
              label="Kohlenhydrate (g)"
              value={form.carbs}
              onChangeText={setField('carbs')}
              keyboardType="decimal-pad"
              style={{ flex: 1 }}
            />
            <Field
              label="Fett (g)"
              value={form.fat}
              onChangeText={setField('fat')}
              keyboardType="decimal-pad"
              style={{ flex: 1 }}
            />
          </View>
          {params.barcode ? (
            <Label secondary size={13}>
              Barcode {params.barcode} wird mit gespeichert.
            </Label>
          ) : null}
        </Card>
      ) : food ? (
        <Card>
          <Label weight="700" size={20}>
            {food.name}
          </Label>
          {food.brand ? <Label secondary>{food.brand}</Label> : null}
          <Label secondary size={13}>
            pro 100 g: {formatNumber(food.kcal)} kcal · E {formatNumber(food.protein, 1)} · K{' '}
            {formatNumber(food.carbs, 1)} · F {formatNumber(food.fat, 1)}
          </Label>
        </Card>
      ) : null}

      <Card>
        <Field
          label="Menge (g)"
          value={grams}
          onChangeText={setGrams}
          keyboardType="decimal-pad"
          selectTextOnFocus
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one }}>
          {MEALS.map((m) => (
            <Pressable
              key={m}
              onPress={() => setMeal(m)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: m === meal ? theme.tint : theme.backgroundSelected,
              }}>
              <Label size={14} style={{ color: m === meal ? theme.tintText : theme.text }}>
                {m}
              </Label>
            </Pressable>
          ))}
        </View>
      </Card>

      {current ? (
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Stat label="kcal" value={current.kcal * factor} color={theme.tint} />
          <Stat label="Eiweiß" value={current.protein * factor} color={MacroColors.protein} />
          <Stat label="Kohlenh." value={current.carbs * factor} color={MacroColors.carbs} />
          <Stat label="Fett" value={current.fat * factor} color={MacroColors.fat} />
        </Card>
      ) : null}

      <Button
        title="Eintragen"
        disabled={!current || !(g > 0)}
        loading={saving}
        onPress={onSave}
      />
    </Screen>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Label weight="800" size={20} style={{ color }}>
        {formatNumber(value)}
      </Label>
      <Label secondary size={12}>
        {label}
      </Label>
    </View>
  );
}
