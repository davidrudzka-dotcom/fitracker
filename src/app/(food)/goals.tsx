import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Field, Label, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { getGoals, saveGoals, type Goals } from '@/db/nutrition';
import { formatNumber, parseDecimal } from '@/lib/format';

const FIELDS: { key: keyof Goals; label: string }[] = [
  { key: 'kcal', label: 'Kalorien (kcal)' },
  { key: 'protein', label: 'Eiweiß (g)' },
  { key: 'carbs', label: 'Kohlenhydrate (g)' },
  { key: 'fat', label: 'Fett (g)' },
];

export default function GoalsScreen() {
  const db = useSQLiteContext();
  const [values, setValues] = useState<Record<keyof Goals, string> | null>(null);

  useEffect(() => {
    getGoals(db).then((g) =>
      setValues({
        kcal: String(g.kcal),
        protein: String(g.protein),
        carbs: String(g.carbs),
        fat: String(g.fat),
      })
    );
  }, [db]);

  if (!values) return <Screen />;

  const parsed = {
    kcal: parseDecimal(values.kcal),
    protein: parseDecimal(values.protein),
    carbs: parseDecimal(values.carbs),
    fat: parseDecimal(values.fat),
  };
  const valid = Object.values(parsed).every((v) => Number.isFinite(v) && v >= 0);
  // 4 kcal per g protein and carbs, 9 kcal per g fat.
  const fromMacros = parsed.protein * 4 + parsed.carbs * 4 + parsed.fat * 9;

  async function onSave() {
    await saveGoals(db, parsed);
    router.back();
  }

  return (
    <Screen>
      <Card>
        {FIELDS.map((f) => (
          <Field
            key={f.key}
            label={f.label}
            value={values[f.key]}
            onChangeText={(t) => setValues({ ...values, [f.key]: t })}
            keyboardType="decimal-pad"
          />
        ))}
      </Card>
      {valid ? (
        <View style={{ paddingHorizontal: Spacing.one }}>
          <Label secondary size={13}>
            Deine Makros ergeben {formatNumber(fromMacros)} kcal (Eiweiß und Kohlenhydrate 4 kcal/g,
            Fett 9 kcal/g).
          </Label>
        </View>
      ) : null}
      <Button title="Speichern" disabled={!valid} onPress={onSave} />
    </Screen>
  );
}
