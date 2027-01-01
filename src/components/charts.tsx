import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';
import { formatNumber } from '@/lib/format';

const PAD = { top: 12, right: 12, bottom: 24, left: 40 };

function useWidth() {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return { width, onLayout };
}

/** Rounds the axis range out to "nice" numbers and returns 4 gridline values. */
function niceTicks(min: number, max: number): number[] {
  if (min === max) {
    min = min - 1;
    max = max + 1;
  }
  const rawStep = (max - min) / 3;
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rawStep) ?? rawStep;
  const start = Math.floor(min / step) * step;
  const ticks = [start];
  for (let i = 1; ticks[ticks.length - 1] < max && i < 8; i++) ticks.push(start + i * step);
  return ticks;
}

export type LinePoint = { label: string; value: number };

export function LineChart({
  points,
  color,
  height = 180,
  unit = '',
}: {
  points: LinePoint[];
  color: string;
  height?: number;
  unit?: string;
}) {
  const theme = useTheme();
  const { width, onLayout } = useWidth();
  const values = points.map((p) => p.value);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];

  const innerW = Math.max(width - PAD.left - PAD.right, 1);
  const innerH = height - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - ((v - yMin) / (yMax - yMin)) * innerH;

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.value)}`).join(' ');
  // Show at most ~5 x labels so they do not overlap.
  const labelEvery = Math.max(1, Math.ceil(points.length / 5));

  return (
    <View onLayout={onLayout} style={{ height }}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {ticks.map((t) => (
            <Line
              key={`g${t}`}
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke={theme.border}
              strokeWidth={1}
            />
          ))}
          {ticks.map((t) => (
            <SvgText
              key={`t${t}`}
              x={PAD.left - 6}
              y={y(t) + 4}
              fontSize={11}
              fill={theme.textSecondary}
              textAnchor="end">
              {formatNumber(t, 1)}
              {unit}
            </SvgText>
          ))}
          <Path d={path} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
          {points.map((p, i) => (
            <Circle key={i} cx={x(i)} cy={y(p.value)} r={3.5} fill={color} />
          ))}
          {points.map((p, i) =>
            i % labelEvery === 0 || i === points.length - 1 ? (
              <SvgText
                key={`x${i}`}
                x={x(i)}
                y={height - 6}
                fontSize={11}
                fill={theme.textSecondary}
                textAnchor="middle">
                {p.label}
              </SvgText>
            ) : null
          )}
        </Svg>
      ) : null}
    </View>
  );
}

export function BarChart({
  bars,
  color,
  target,
  height = 160,
}: {
  bars: LinePoint[];
  color: string;
  /** Optional dashed reference line, e.g. the calorie goal. */
  target?: number;
  height?: number;
}) {
  const theme = useTheme();
  const { width, onLayout } = useWidth();
  const max = Math.max(...bars.map((b) => b.value), target ?? 0, 1);
  const ticks = niceTicks(0, max);
  const yMax = ticks[ticks.length - 1];

  const innerW = Math.max(width - PAD.left - PAD.right, 1);
  const innerH = height - PAD.top - PAD.bottom;
  const slot = innerW / bars.length;
  const barW = Math.max(Math.min(slot * 0.6, 24), 2);
  const y = (v: number) => PAD.top + innerH - (v / yMax) * innerH;
  const labelEvery = Math.max(1, Math.ceil(bars.length / 7));

  return (
    <View onLayout={onLayout} style={{ height }}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {ticks.map((t) => (
            <Line
              key={`g${t}`}
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke={theme.border}
              strokeWidth={1}
            />
          ))}
          {ticks.map((t) => (
            <SvgText
              key={`t${t}`}
              x={PAD.left - 6}
              y={y(t) + 4}
              fontSize={11}
              fill={theme.textSecondary}
              textAnchor="end">
              {formatNumber(t)}
            </SvgText>
          ))}
          {bars.map((b, i) => {
            const cx = PAD.left + slot * i + slot / 2;
            const h = Math.max(PAD.top + innerH - y(b.value), b.value > 0 ? 2 : 0);
            return (
              <Rect
                key={i}
                x={cx - barW / 2}
                y={PAD.top + innerH - h}
                width={barW}
                height={h}
                rx={Math.min(4, barW / 2)}
                fill={color}
              />
            );
          })}
          {target ? (
            <Line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(target)}
              y2={y(target)}
              stroke={theme.text}
              strokeWidth={1.5}
              strokeDasharray="5,4"
            />
          ) : null}
          {bars.map((b, i) =>
            i % labelEvery === 0 || i === bars.length - 1 ? (
              <SvgText
                key={`x${i}`}
                x={PAD.left + slot * i + slot / 2}
                y={height - 6}
                fontSize={11}
                fill={theme.textSecondary}
                textAnchor="middle">
                {b.label}
              </SvgText>
            ) : null
          )}
        </Svg>
      ) : null}
    </View>
  );
}
