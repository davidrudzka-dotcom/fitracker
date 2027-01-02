import type { AndroidSymbol, SFSymbol } from 'expo-symbols';

/** An icon as SF Symbol (iOS) plus Material Symbol (web preview, Android). */
export type IconName = { sf: SFSymbol; md: AndroidSymbol };

export const Icons = {
  add: { sf: 'plus', md: 'add' },
  back: { sf: 'chevron.left', md: 'chevron_left' },
  forward: { sf: 'chevron.right', md: 'chevron_right' },
  close: { sf: 'xmark', md: 'close' },
  check: { sf: 'checkmark', md: 'check' },
  trash: { sf: 'trash', md: 'delete' },
  dumbbell: { sf: 'dumbbell.fill', md: 'fitness_center' },
  calendar: { sf: 'calendar', md: 'calendar_today' },
  history: { sf: 'clock.arrow.circlepath', md: 'history' },
  play: { sf: 'play.fill', md: 'play_arrow' },
  pause: { sf: 'pause.fill', md: 'pause' },
  lap: { sf: 'flag.fill', md: 'flag' },
  reset: { sf: 'arrow.counterclockwise', md: 'restart_alt' },
  stopwatch: { sf: 'stopwatch.fill', md: 'timer' },
  flame: { sf: 'flame.fill', md: 'local_fire_department' },
  scale: { sf: 'scalemass.fill', md: 'monitor_weight' },
  barcode: { sf: 'barcode.viewfinder', md: 'barcode_scanner' },
  search: { sf: 'magnifyingglass', md: 'search' },
  edit: { sf: 'square.and.pencil', md: 'edit' },
  bookmark: { sf: 'bookmark.fill', md: 'bookmark' },
  target: { sf: 'target', md: 'track_changes' },
  chart: { sf: 'chart.bar.fill', md: 'bar_chart' },
  trend: { sf: 'chart.line.uptrend.xyaxis', md: 'trending_up' },
  body: { sf: 'figure.arms.open', md: 'accessibility_new' },
  trophy: { sf: 'trophy.fill', md: 'emoji_events' },
  breakfast: { sf: 'sun.horizon.fill', md: 'wb_twilight' },
  lunch: { sf: 'sun.max.fill', md: 'light_mode' },
  dinner: { sf: 'moon.stars.fill', md: 'bedtime' },
  snack: { sf: 'carrot.fill', md: 'nutrition' },
} satisfies Record<string, IconName>;
