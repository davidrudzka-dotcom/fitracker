import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { LineChart } from '@/components/charts';
import { Button, Card, Divider, Field, IconBadge, Label, Row, Stat } from '@/components/ui';
import { Icons } from '@/constants/icons';
import { Spacing } from '@/constants/theme';
import { deleteBodyWeight, saveBodyWeight, type BodyWeight } from '@/db/body';
import { useTheme } from '@/hooks/use-theme';
import {
  addDays,
  formatDayLabel,
  formatNumber,
  formatShortDate,
  fromDayKey,
  parseDecimal,
  toDayKey,
} from '@/lib/format';

const CHART_DAYS = 90;

/** Body weight: enter today's value, see the trend and recent entries. */
export function BodyWeightCard({
  entries,
  onChange,
}: {
  /** Newest first. */
  entries: BodyWeight[];
  onChange: () => void;
}) {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [input, setInput] = useState('');

  const today = toDayKey(new Date());
  const value = parseDecimal(input);
  const valid = Number.isFinite(value) && value > 20 && value < 400;

  const latest = entries[0];
  const since = addDays(today, -CHART_DAYS);
  const chartPoints = entries
    .filter((e) => e.day >= since)
    .reverse()
    .map((e) => ({ label: formatShortDate(fromDayKey(e.day).toISOString()), value: e.weight }));
  const change = chartPoints.length > 1 ? chartPoints[chartPoints.length - 1].value - chartPoints[0].value : null;

  async function onSave() {
    await saveBodyWeight(db, today, value);
    setInput('');
    onChange();
  }

  function confirmDelete(entry: BodyWeight) {
    Alert.alert(`Eintrag vom ${formatDayLabel(entry.day)} löschen?`, undefined, [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: async () => {
          await deleteBodyWeight(db, entry.id);
          onChange();
        },
      },
    ]);
  }

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.four }}>
        <IconBadge icon={Icons.scale} size={44} />
        <Stat
          label="Aktuell"
          value={latest ? formatNumber(latest.weight, 1) : '–'}
          unit={latest ? 'kg' : undefined}
        />
        {change !== null ? (
          <Stat
            label={`Letzte ${CHART_DAYS} Tage`}
            value={`${change > 0 ? '+' : ''}${formatNumber(change, 1)}`}
            unit="kg"
          />
        ) : null}
      </View>

      {chartPoints.length > 1 ? (
        <LineChart points={chartPoints} color={theme.tint} unit="" />
      ) : (
        <Label secondary size={13}>
          Ab zwei Einträgen erscheint hier dein Verlauf.
        </Label>
      )}

      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-end' }}>
        <Field
          label={latest?.day === today ? 'Heutiges Gewicht ändern (kg)' : 'Gewicht heute (kg)'}
          value={input}
          onChangeText={setInput}
          keyboardType="decimal-pad"
          placeholder={latest ? formatNumber(latest.weight, 1) : 'z. B. 80,5'}
          style={{ flex: 1 }}
        />
        <Button title="Speichern" icon={Icons.check} disabled={!valid} onPress={onSave} />
      </View>

      {entries.slice(0, 5).map((entry) => (
        <View key={entry.id}>
          <Divider />
          <Row onLongPress={() => confirmDelete(entry)} style={{ paddingVertical: 8 }}>
            <Label style={{ flex: 1 }}>{formatDayLabel(entry.day)}</Label>
            <Label weight="700" rounded>
              {formatNumber(entry.weight, 1)} kg
            </Label>
          </Row>
        </View>
      ))}
      {entries.length > 0 ? (
        <Label secondary size={12}>
          Lange drücken, um einen Eintrag zu löschen.
        </Label>
      ) : null}
    </Card>
  );
}
