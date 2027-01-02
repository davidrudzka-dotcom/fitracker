import { View } from 'react-native';

import { Ring } from '@/components/charts';
import { Card, Label, ProgressBar } from '@/components/ui';
import { MacroColors, Radius } from '@/constants/theme';
import type { Goals, Totals } from '@/db/nutrition';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber } from '@/lib/format';

export function MacroSummary({ totals, goals }: { totals: Totals; goals: Goals }) {
  const theme = useTheme();
  const remaining = goals.kcal - totals.kcal;
  const over = remaining < 0;

  const macros = [
    { label: 'Eiweiß', value: totals.protein, goal: goals.protein, color: MacroColors.protein },
    { label: 'Kohlenhydrate', value: totals.carbs, goal: goals.carbs, color: MacroColors.carbs },
    { label: 'Fett', value: totals.fat, goal: goals.fat, color: MacroColors.fat },
  ];

  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Label weight="600" size={17}>
          Kalorien
        </Label>
        <View
          style={{
            backgroundColor: over ? theme.dangerSoft : theme.tintSoft,
            borderRadius: Radius.pill,
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}>
          <Label
            size={13}
            weight="700"
            rounded
            style={{ color: over ? theme.danger : theme.tint }}>
            {over ? `${formatNumber(-remaining)} drüber` : `${formatNumber(remaining)} übrig`}
          </Label>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
        <Ring value={totals.kcal} max={goals.kcal} size={128} stroke={14}>
          <Label rounded weight="600" size={26}>
            {formatNumber(totals.kcal)}
          </Label>
          <Label secondary size={12} weight="600">
            von {formatNumber(goals.kcal)}
          </Label>
        </Ring>

        <View style={{ flex: 1, gap: 12 }}>
          {macros.map((m) => (
            <View key={m.label} style={{ gap: 5 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Label size={13} weight="600">
                  {m.label}
                </Label>
                <Label secondary size={12} weight="600" rounded>
                  <Label size={12} weight="700" rounded>
                    {formatNumber(m.value)}
                  </Label>{' '}
                  / {formatNumber(m.goal)} g
                </Label>
              </View>
              <ProgressBar value={m.value} max={m.goal} color={m.color} />
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}
