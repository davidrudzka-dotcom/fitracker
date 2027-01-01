import { View } from 'react-native';

import { Card, Label, ProgressBar } from '@/components/ui';
import { MacroColors, Spacing } from '@/constants/theme';
import type { Goals, Totals } from '@/db/nutrition';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber } from '@/lib/format';

export function MacroSummary({ totals, goals }: { totals: Totals; goals: Goals }) {
  const theme = useTheme();
  const remaining = goals.kcal - totals.kcal;

  const macros = [
    { label: 'Eiweiß', value: totals.protein, goal: goals.protein, color: MacroColors.protein },
    { label: 'Kohlenhydrate', value: totals.carbs, goal: goals.carbs, color: MacroColors.carbs },
    { label: 'Fett', value: totals.fat, goal: goals.fat, color: MacroColors.fat },
  ];

  return (
    <Card style={{ gap: Spacing.three }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <Label secondary size={13}>
            Kalorien
          </Label>
          <Label weight="800" size={34}>
            {formatNumber(totals.kcal)}
            <Label secondary size={17}>
              {' '}
              / {formatNumber(goals.kcal)} kcal
            </Label>
          </Label>
        </View>
        <Label
          weight="600"
          size={14}
          style={{ color: remaining < 0 ? theme.danger : theme.textSecondary, marginBottom: 6 }}>
          {remaining >= 0
            ? `${formatNumber(remaining)} übrig`
            : `${formatNumber(-remaining)} drüber`}
        </Label>
      </View>
      <ProgressBar value={totals.kcal} max={goals.kcal} color={theme.tint} />

      <View style={{ flexDirection: 'row', gap: Spacing.three }}>
        {macros.map((m) => (
          <View key={m.label} style={{ flex: 1, gap: Spacing.one }}>
            <Label secondary size={12}>
              {m.label}
            </Label>
            <Label weight="700" size={15}>
              {formatNumber(m.value)}
              <Label secondary size={12}> / {formatNumber(m.goal)} g</Label>
            </Label>
            <ProgressBar value={m.value} max={m.goal} color={m.color} />
          </View>
        ))}
      </View>
    </Card>
  );
}
