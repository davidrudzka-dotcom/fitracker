import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Label } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { BACK, FIGURE, FRONT, SILHOUETTE, type MuscleShape } from '@/lib/body-shapes';
import {
  muscleStatus,
  STATUS_COLORS,
  STATUS_LABELS,
  type MuscleId,
  type MuscleStatus,
} from '@/lib/muscles';

/** Neutral colours: the body itself and a muscle without highlight. */
export function useBodyColors() {
  const dark = useColorScheme() === 'dark';
  return {
    body: dark ? '#2C2C2E' : '#E5E5EA',
    idle: dark ? '#48484A' : '#C7C7CC',
  };
}

/** Traffic-light colour for a weekly set count (neutral when untrained). */
export function useMuscleColor() {
  const { idle } = useBodyColors();
  return (sets: number) => {
    const status = muscleStatus(sets);
    return status === 'none' ? idle : STATUS_COLORS[status];
  };
}

type FillFn = (muscle: MuscleId) => string | undefined;

function Figure({
  shapes,
  label,
  fill,
  onPressMuscle,
}: {
  shapes: MuscleShape[];
  label?: string;
  fill: FillFn;
  onPressMuscle?: (muscle: MuscleId) => void;
}) {
  const theme = useTheme();
  const { body, idle } = useBodyColors();
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: Spacing.one }}>
      <Svg
        viewBox={`0 0 ${FIGURE.width} ${FIGURE.height}`}
        width="100%"
        style={{ aspectRatio: FIGURE.width / FIGURE.height }}>
        {SILHOUETTE.map((d, i) => (
          <Path key={`s${i}`} d={d} fill={body} />
        ))}
        {shapes.map((s, i) => (
          <Path
            key={`m${i}`}
            d={s.d}
            fill={fill(s.muscle) ?? idle}
            stroke={theme.backgroundElement}
            strokeWidth={1.3}
            strokeLinejoin="round"
            onPress={onPressMuscle ? () => onPressMuscle(s.muscle) : undefined}
          />
        ))}
      </Svg>
      {label ? (
        <Label secondary size={12} weight="600">
          {label}
        </Label>
      ) : null}
    </View>
  );
}

/**
 * Anatomical front and back view. `fill` decides each muscle's colour;
 * muscles it leaves undefined are drawn neutral.
 */
export function BodyMap({
  fill,
  onPressMuscle,
  compact,
}: {
  fill: FillFn;
  onPressMuscle?: (muscle: MuscleId) => void;
  /** Smaller, without the Vorne/Hinten labels. */
  compact?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: compact ? Spacing.two : Spacing.three,
        paddingHorizontal: compact ? Spacing.five : Spacing.two,
      }}>
      <Figure
        shapes={FRONT}
        label={compact ? undefined : 'Vorne'}
        fill={fill}
        onPressMuscle={onPressMuscle}
      />
      <Figure
        shapes={BACK}
        label={compact ? undefined : 'Hinten'}
        fill={fill}
        onPressMuscle={onPressMuscle}
      />
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Label secondary size={12} weight="600">
        {label}
      </Label>
    </View>
  );
}

export function Legend({ items }: { items: { color: string; label: string }[] }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: Spacing.three,
        rowGap: Spacing.one,
        justifyContent: 'center',
      }}>
      {items.map((i) => (
        <LegendItem key={i.label} color={i.color} label={i.label} />
      ))}
    </View>
  );
}

export function StatusLegend() {
  const { idle } = useBodyColors();
  const statuses: MuscleStatus[] = ['none', 'low', 'ok', 'good'];
  return (
    <Legend
      items={statuses.map((s) => ({
        color: s === 'none' ? idle : STATUS_COLORS[s],
        label: STATUS_LABELS[s],
      }))}
    />
  );
}
