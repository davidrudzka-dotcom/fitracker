import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { GradientCard, Icon } from '@/components/ui';
import { Icons, type IconName } from '@/constants/icons';
import { Fonts, Gradient, Radius, Spacing } from '@/constants/theme';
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
    <GradientCard style={{ gap: Spacing.three }}>
      <View style={styles.header}>
        <Icon icon={Icons.stopwatch} size={15} color="white" />
        <Text style={styles.headerText}>STOPPUHR</Text>
      </View>

      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        <TimeTile label="GESAMTZEIT" value={formatDuration(total)} />
        <TimeTile label={`RUNDE ${lapNumber}`} value={formatDuration(lapTime)} />
      </View>

      <View style={{ flexDirection: 'row', gap: Spacing.two }}>
        {running || !started ? (
          <WatchButton
            title="Runde"
            icon={Icons.lap}
            onPress={stopwatch.lap}
            disabled={!running}
          />
        ) : (
          <WatchButton title="Zurücksetzen" icon={Icons.reset} onPress={stopwatch.reset} />
        )}
        <WatchButton
          title={running ? 'Stopp' : started ? 'Weiter' : 'Start'}
          icon={running ? Icons.pause : Icons.play}
          onPress={running ? stopwatch.pause : stopwatch.start}
          solid
        />
      </View>

      {visibleLaps.length > 0 ? (
        <View style={styles.laps}>
          <View style={styles.lapRow}>
            <Text style={[styles.lapHead, { flex: 1 }]}>RUNDE</Text>
            <Text style={styles.lapHead}>ZEIT</Text>
            <Text style={[styles.lapHead, { minWidth: 56, textAlign: 'right' }]}>GESAMT</Text>
          </View>
          {visibleLaps.map((l) => (
            <View key={l.n} style={styles.lapRow}>
              <Text style={[styles.lapText, { flex: 1 }]}>Runde {l.n}</Text>
              <Text style={[styles.lapText, styles.lapTime]}>{formatDuration(l.time)}</Text>
              <Text style={[styles.lapText, styles.lapTotal]}>{formatDuration(l.endedAt)}</Text>
            </View>
          ))}
          {lapRows.length > VISIBLE_LAPS ? (
            <Pressable onPress={() => setShowAll(!showAll)} hitSlop={8}>
              <Text style={[styles.lapText, { fontWeight: '700', paddingTop: 4 }]}>
                {showAll ? 'Weniger anzeigen' : `Alle ${lapRows.length} Runden anzeigen`}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.toggleRow}>
        <Text style={[styles.lapText, { flex: 1 }]}>Nach jedem Satz neue Runde (Pausenzeit)</Text>
        <Switch
          value={autoLap}
          onValueChange={onAutoLapChange}
          trackColor={{ true: 'rgba(255,255,255,0.45)', false: 'rgba(0,0,0,0.18)' }}
          ios_backgroundColor="rgba(0,0,0,0.18)"
          thumbColor="white"
        />
      </View>
    </GradientCard>
  );
}

function TimeTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

function WatchButton({
  title,
  icon,
  onPress,
  disabled,
  solid,
}: {
  title: string;
  icon: IconName;
  onPress: () => void;
  disabled?: boolean;
  solid?: boolean;
}) {
  const fg = solid ? Gradient[1] : 'white';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.watchButton,
        {
          backgroundColor: solid ? 'white' : 'rgba(255,255,255,0.2)',
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}>
      <Icon icon={icon} size={15} color={fg} />
      <Text style={{ color: fg, fontSize: 16, fontWeight: '700' }}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerText: { color: 'white', fontSize: 13, fontWeight: '800', letterSpacing: 1.2 },
  tile: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: Radius.medium,
    borderCurve: 'continuous',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 2,
  },
  tileLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  tileValue: {
    color: 'white',
    fontSize: 40,
    fontWeight: '700',
    fontFamily: Fonts?.rounded,
    fontVariant: ['tabular-nums'],
  },
  watchButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  laps: {
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.35)',
    paddingTop: Spacing.three,
  },
  lapHead: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  lapRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  lapText: { color: 'rgba(255,255,255,0.92)', fontSize: 15, fontWeight: '600' },
  lapTime: { fontFamily: Fonts?.rounded, fontVariant: ['tabular-nums'], fontWeight: '700' },
  lapTotal: {
    fontFamily: Fonts?.rounded,
    fontVariant: ['tabular-nums'],
    color: 'rgba(255,255,255,0.65)',
    minWidth: 56,
    textAlign: 'right',
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
