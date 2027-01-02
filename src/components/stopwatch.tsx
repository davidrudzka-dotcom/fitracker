import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Button, Card, Label } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration } from '@/lib/format';

export type Stopwatch = ReturnType<typeof useStopwatch>;

/**
 * Timestamp-based stopwatch: it keeps counting correctly while the app is in
 * the background or the screen re-renders, because it stores when it started.
 */
export function useStopwatch() {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [accumulated, setAccumulated] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (startedAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [startedAt]);

  const running = startedAt !== null;
  const elapsed = accumulated + (startedAt !== null ? Math.max(0, now - startedAt) : 0);

  return {
    running,
    elapsed,
    start() {
      const t = Date.now();
      setNow(t);
      setStartedAt(t);
    },
    pause() {
      if (startedAt === null) return;
      setAccumulated((a) => a + Math.max(0, Date.now() - startedAt));
      setStartedAt(null);
    },
    reset() {
      setStartedAt(null);
      setAccumulated(0);
    },
    /** Back to 0:00 and running, e.g. as a rest timer after a set. */
    restart() {
      const t = Date.now();
      setAccumulated(0);
      setNow(t);
      setStartedAt(t);
    },
  };
}

export function StopwatchCard({
  stopwatch,
  autoRestart,
  onAutoRestartChange,
}: {
  stopwatch: Stopwatch;
  autoRestart: boolean;
  onAutoRestartChange: (value: boolean) => void;
}) {
  const theme = useTheme();
  const { running, elapsed } = stopwatch;

  return (
    <Card>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Label secondary size={13}>
            Stoppuhr
          </Label>
          <Text style={[styles.time, { color: running ? theme.tint : theme.text }]}>
            {formatDuration(elapsed)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          {elapsed > 0 && !running ? (
            <Button title="Reset" variant="secondary" onPress={stopwatch.reset} />
          ) : null}
          <Button
            title={running ? 'Pause' : elapsed > 0 ? 'Weiter' : 'Start'}
            variant={running ? 'secondary' : 'primary'}
            onPress={running ? stopwatch.pause : stopwatch.start}
            style={{ minWidth: 92 }}
          />
        </View>
      </View>
      <View style={styles.row}>
        <Label secondary size={14} style={{ flex: 1 }}>
          Nach jedem Satz neu starten (Pausenzeit)
        </Label>
        <Switch value={autoRestart} onValueChange={onAutoRestartChange} trackColor={{ true: theme.tint }} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  time: {
    fontSize: 40,
    fontWeight: '700',
    fontFamily: Fonts?.mono,
    fontVariant: ['tabular-nums'],
  },
});
