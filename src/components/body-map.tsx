import { View } from 'react-native';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';

import { Label } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import type { MuscleCounts } from '@/db/training';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import {
  muscleStatus,
  STATUS_COLORS,
  STATUS_LABELS,
  type MuscleId,
  type MuscleStatus,
} from '@/lib/muscles';
import { BACK, FRONT, NEUTRAL, type Shape } from '@/lib/body-shapes';

function ShapeView({ shape, fill, stroke, onPress }: {
  shape: Shape;
  fill: string;
  stroke: string;
  onPress?: () => void;
}) {
  const common = { fill, stroke, strokeWidth: 1.5, onPress };
  switch (shape.kind) {
    case 'path':
      return <Path d={shape.d} {...common} />;
    case 'ellipse':
      return <Ellipse cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} {...common} />;
    case 'rect':
      return (
        <Rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.r} {...common} />
      );
  }
}

function useStatusFill() {
  const scheme = useColorScheme();
  const untrained = scheme === 'dark' ? '#4A4A4F' : '#B8B8BE';
  return (status: MuscleStatus) => (status === 'none' ? untrained : STATUS_COLORS[status]);
}

function Figure({
  regions,
  counts,
  label,
  onPressMuscle,
}: {
  regions: [MuscleId, Shape[]][];
  counts: MuscleCounts;
  label: string;
  onPressMuscle?: (muscle: MuscleId) => void;
}) {
  const theme = useTheme();
  const fillFor = useStatusFill();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Svg viewBox="0 0 160 340" width="100%" style={{ aspectRatio: 160 / 340 }}>
        <G>
          {NEUTRAL.map((s, i) => (
            <ShapeView key={`n${i}`} shape={s} fill={theme.backgroundSelected} stroke={theme.backgroundElement} />
          ))}
          {regions.map(([muscle, shapes]) =>
            shapes.map((s, i) => (
              <ShapeView
                key={`${muscle}${i}`}
                shape={s}
                fill={fillFor(muscleStatus(counts[muscle] ?? 0))}
                stroke={theme.backgroundElement}
                onPress={onPressMuscle ? () => onPressMuscle(muscle) : undefined}
              />
            ))
          )}
        </G>
      </Svg>
      <Label secondary size={13}>
        {label}
      </Label>
    </View>
  );
}

export function BodyMap({
  counts,
  onPressMuscle,
}: {
  counts: MuscleCounts;
  onPressMuscle?: (muscle: MuscleId) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: Spacing.three, paddingHorizontal: Spacing.four }}>
      <Figure regions={FRONT} counts={counts} label="Vorne" onPressMuscle={onPressMuscle} />
      <Figure regions={BACK} counts={counts} label="Hinten" onPressMuscle={onPressMuscle} />
    </View>
  );
}

export function StatusLegend() {
  const fillFor = useStatusFill();
  const statuses: MuscleStatus[] = ['none', 'low', 'ok', 'good'];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, justifyContent: 'center' }}>
      {statuses.map((s) => (
        <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.one }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: fillFor(s) }} />
          <Label secondary size={12}>
            {STATUS_LABELS[s]}
          </Label>
        </View>
      ))}
    </View>
  );
}

export function useMuscleColor() {
  const fillFor = useStatusFill();
  return (sets: number) => fillFor(muscleStatus(sets));
}
