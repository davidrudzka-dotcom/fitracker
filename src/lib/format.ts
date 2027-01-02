/** Local calendar day as YYYY-MM-DD (not UTC, so late-evening entries land on the right day). */
export function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDayKey(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(day: string, delta: number): string {
  const date = fromDayKey(day);
  date.setDate(date.getDate() + delta);
  return toDayKey(date);
}

export function formatDayLabel(day: string): string {
  const today = toDayKey(new Date());
  if (day === today) return 'Heute';
  if (day === addDays(today, -1)) return 'Gestern';
  return fromDayKey(day).toLocaleDateString('de-DE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

/** "Samstag, 2. Januar" */
export function formatLongDate(date: Date): string {
  return date.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleDateString('de-DE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
}

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString('de-DE', { maximumFractionDigits: digits });
}

/** Accepts "82,5" as well as "82.5". Returns NaN for empty or invalid input. */
export function parseDecimal(input: string): number {
  const cleaned = input.trim().replace(',', '.');
  if (cleaned === '') return NaN;
  return Number(cleaned);
}

/** Monday of the local calendar week containing `date`, as YYYY-MM-DD. */
export function weekStartKey(date: Date): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - daysSinceMonday);
  return toDayKey(d);
}

/** ISO 8601 calendar week number. */
export function isoWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function formatWeekLabel(weekKey: string): string {
  const current = weekStartKey(new Date());
  if (weekKey === current) return 'Diese Woche';
  if (weekKey === addDays(current, -7)) return 'Letzte Woche';
  const start = fromDayKey(weekKey);
  const end = fromDayKey(addDays(weekKey, 6));
  const fmt = (d: Date) => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
  return `KW ${isoWeekNumber(start)} · ${fmt(start)}–${fmt(end)}`;
}

/** Elapsed milliseconds as m:ss, or h:mm:ss from one hour on. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Estimated one-rep max (Epley). */
export function estimateOneRepMax(weight: number, reps: number): number {
  if (reps <= 1) return weight;
  return weight * (1 + reps / 30);
}
