import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, Card, Divider, Label } from '@/components/ui';
import { Icons } from '@/constants/icons';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getSetting, setSetting } from '@/db/settings';
import { formatDuration } from '@/lib/format';

export type Stopwatch = ReturnType<typeof useStopwatch>;

type State = {
  /** When the current running stretch began (ms), null while stopped. */
  startedAt: number | null;
  /** Time from earlier running stretches. */
  accumulated: number;
  /** Total time at which the current lap began. */
  lapStart: number;
  /** Durations of finished laps, oldest first. */
  laps: number[];
};

const EMPTY: State = { startedAt: null, accumulated: 0, lapStart: 0, laps: [] };
const STATE_KEY = 'stopwatch.state';

function totalAt(s: State, t: number) {
  return s.accumulated + (s.startedAt !== null ? Math.max(0, t - s.startedAt) : 0);
}

/**
 * Stopwatch with laps: a total time and the time of the current lap.
 * It stores timestamps (in the database), so it keeps counting while the app
 * is in the background and survives the app being closed.
 */
export function useStopwatch() {
  const db = useSQLiteContext();
  const [state, setState] = useState<State>(EMPTY);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    getSetting<State>(db, STATE_KEY, EMPTY).then((saved) => {
      // Only restore if nothing was pressed while loading.
      setState((cur) => (cur === EMPTY ? saved : cur));
      setNow(Date.now());
    });
  }, [db]);

  useEffect(() => {
    if (state.startedAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [state.startedAt]);

  function update(next: State) {
    setState(next);
    setNow(Date.now());
    setSetting(db, STATE_KEY, next);
  }

  const running = state.startedAt !== null;
  const total = totalAt(state, now);

  /** Ends the current lap at total time `t` (no-op for an empty lap). */
  function withLap(s: State, t: number): State {
    const lapTime = t - s.lapStart;
    return lapTime > 0 ? { ...s, laps: [...s.laps, lapTime], lapStart: t } : s;
  }

  return {
    running,
    total,
    lapTime: total - state.lapStart,
    lapNumber: state.laps.length + 1,
    laps: state.laps,
    start() {
      if (running) return;
      update({ ...state, startedAt: Date.now() });
    },
    pause() {
      if (!running) return;
      update({ ...state, accumulated: totalAt(state, Date.now()), startedAt: null });
    },
    reset() {
      update(EMPTY);
    },
    lap() {
      if (!running) return;
      const t = Date.now();
      // Fold the running stretch into `accumulated` so lap maths stays simple.
      const base = { ...state, accumulated: totalAt(state, t), startedAt: t };
      update(withLap(base, base.accumulated));
    },
    /** After a logged set: start a new lap (the rest time), starting the watch if needed. */
    markSet() {
      const t = Date.now();
      const base = { ...state, accumulated: totalAt(state, t), startedAt: t };
      update(withLap(base, base.accumulated));
    },
  };
}

const VISIBLE_LAPS = 4;

export function StopwatchCard({
  stopwatch,
  autoLap,
  onAutoLapChange,
}: {
  stopwatch: Stopwatch;
  autoLap: boolean;
  onAutoLapChange: (value: boolean) => void;
}) {
  const theme = useTheme();
  const { running, total, lapTime, lapNumber, laps } = stopwatch;
  const [showAll, setShowAll] = useState(false);
  const started = total > 0 || running;

  // Newest lap first, with the total time at which it ended.
  const lapRows: { n: number; time: number; endedAt: number }[] = [];
  for (let i = 0, sum = 0; i < laps.length; i++) {
    sum += laps[i];
    lapRows.unshift({ n: i + 1, time: laps[i], endedAt: sum });
  }
  const visibleLaps = showAll ? lapRows : lapRows.slice(0, VISIBLE_LAPS);

  return (
    <Card style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: Spacing.three }}>
        <View style={{ flex: 1 }}>
          <Label secondary size={13}>
            Gesamtzeit
          </Label>
          <Text
            style={[styles.time, { color: theme.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {formatDuration(total)}
          </Text>
        </View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Label secondary size={13}>
            Runde {lapNumber}
          </Label>
          <Text
            style={[styles.time, { color: theme.tint }]}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {formatDuration(lapTime)}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        {running || !started ? (
          <Button
            title="Runde"
            icon={Icons.lap}
            variant="neutral"
            onPress={stopwatch.lap}
            disabled={!running}
            style={{ flex: 1 }}
          />
        ) : (
          <Button
            title="Zurücksetzen"
            icon={Icons.reset}
            variant="neutral"
            onPress={stopwatch.reset}
            style={{ flex: 1 }}
          />
        )}
        <Button
          title={running ? 'Stopp' : started ? 'Weiter' : 'Start'}
          icon={running ? Icons.pause : Icons.play}
          onPress={running ? stopwatch.pause : stopwatch.start}
          style={{ flex: 1 }}
        />
      </View>

      {visibleLaps.length > 0 ? (
        <View>
          {visibleLaps.map((l) => (
            <View key={l.n}>
              <Divider />
              <View style={styles.lapRow}>
                <Label size={15} style={{ flex: 1 }}>
                  Runde {l.n}
                </Label>
                <Label size={15} weight="600" style={styles.digits}>
                  {formatDuration(l.time)}
                </Label>
                <Label secondary size={15} style={[styles.digits, styles.lapTotal]}>
                  {formatDuration(l.endedAt)}
                </Label>
              </View>
            </View>
          ))}
          {lapRows.length > VISIBLE_LAPS ? (
            <>
              <Divider />
              <Pressable onPress={() => setShowAll(!showAll)} hitSlop={8} style={styles.lapRow}>
                <Label size={15} style={{ color: theme.tint }}>
                  {showAll ? 'Weniger anzeigen' : `Alle ${lapRows.length} Runden anzeigen`}
                </Label>
              </Pressable>
            </>
          ) : null}
        </View>
      ) : null}

      <View>
        <Divider />
        <View style={[styles.lapRow, { paddingBottom: 0 }]}>
          <Label size={15} style={{ flex: 1 }}>
            Nach jedem Satz neue Runde
          </Label>
          <Switch
            value={autoLap}
            onValueChange={onAutoLapChange}
            trackColor={{ true: theme.tint }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  time: {
    fontSize: 44,
    fontWeight: '600',
    fontFamily: Fonts?.rounded,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  digits: { fontFamily: Fonts?.rounded, fontVariant: ['tabular-nums'] },
  lapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: 10,
    minHeight: 44,
  },
  lapTotal: { minWidth: 64, textAlign: 'right' },
});
