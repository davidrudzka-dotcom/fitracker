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

/** Estimated one-rep max (Epley). */
export function estimateOneRepMax(weight: number, reps: number): number {
  if (reps <= 1) return weight;
  return weight * (1 + reps / 30);
}
