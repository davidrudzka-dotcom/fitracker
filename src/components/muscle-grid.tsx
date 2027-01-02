import { Pressable, View } from 'react-native';

import { useMuscleColor } from '@/components/body-map';
import { Label, ProgressBar } from '@/components/ui';
import { Radius } from '@/constants/theme';
import type { MuscleCounts } from '@/db/training';
import { useTheme } from '@/hooks/use-theme';
import { formatNumber } from '@/lib/format';
import { MUSCLE_GROUPS, MUSCLES, THRESHOLDS, type MuscleId } from '@/lib/muscles';

/** Weekly sets per muscle as tiles, grouped by body region. */
export function MuscleGrid({
  counts,
  onPress,
}: {
  counts: MuscleCounts;
  onPress: (muscle: MuscleId) => void;
}) {
  const theme = useTheme();
  const muscleColor = useMuscleColor();

  return (
    <View style={{ gap: 14 }}>
      {MUSCLE_GROUPS.map((group) => (
        <View key={group} style={{ gap: 8 }}>
          <Label
            secondary
            size={12}
            weight="700"
            style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {group}
          </Label>
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 }}>
            {MUSCLES.filter((m) => m.group === group).map((m) => {
              const sets = counts[m.id] ?? 0;
              const color = muscleColor(sets);
              return (
                <Pressable
                  key={m.id}
                  accessibilityRole="button"
                  onPress={() => onPress(m.id)}
                  style={({ pressed }) => ({
                    width: '48.5%',
                    backgroundColor: theme.backgroundSelected,
                    borderRadius: Radius.medium,
                    borderCurve: 'continuous',
                    padding: 12,
                    gap: 6,
                    opacity: pressed ? 0.7 : 1,
                  })}>
                  <Label size={13} weight="600" numberOfLines={1}>
                    {m.label}
                  </Label>
                  <Label
                    rounded
                    weight="800"
                    size={22}
                    style={{ color: sets > 0 ? color : theme.textSecondary }}>
                    {formatNumber(sets, 1)}
                    <Label secondary size={12} weight="600">
                      {sets === 1 ? ' Satz' : ' Sätze'}
                    </Label>
                  </Label>
                  <ProgressBar
                    value={sets}
                    max={THRESHOLDS.good}
                    color={color}
                    trackColor={theme.backgroundElement}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}
