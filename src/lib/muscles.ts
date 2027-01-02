/** Muscles shown on the body map and counted in the weekly set overview. */
export const MUSCLES = [
  { id: 'chest', label: 'Brust', group: 'Brust', hint: 'Großer Brustmuskel' },
  { id: 'front_delts', label: 'Schulter vorne', group: 'Schultern', hint: 'Vorderer Deltamuskel' },
  { id: 'side_delts', label: 'Schulter seitlich', group: 'Schultern', hint: 'Seitlicher Deltamuskel, macht die Schultern breit' },
  { id: 'rear_delts', label: 'Schulter hinten', group: 'Schultern', hint: 'Hinterer Deltamuskel' },
  { id: 'biceps', label: 'Bizeps', group: 'Arme', hint: 'Vorderseite Oberarm' },
  { id: 'triceps', label: 'Trizeps', group: 'Arme', hint: 'Rückseite Oberarm' },
  { id: 'forearms', label: 'Unterarme', group: 'Arme', hint: 'Griffkraft, Handgelenk' },
  { id: 'abs', label: 'Gerader Bauch', group: 'Bauch', hint: 'Sixpack' },
  { id: 'obliques', label: 'Seitlicher Bauch', group: 'Bauch', hint: 'Schräge Bauchmuskeln an der Taille' },
  { id: 'traps', label: 'Trapez', group: 'Rücken', hint: 'Nacken bis Mitte Rücken' },
  { id: 'upper_back', label: 'Oberer Rücken', group: 'Rücken', hint: 'Muskeln auf und zwischen den Schulterblättern' },
  { id: 'lats', label: 'Latissimus', group: 'Rücken', hint: 'Breiter Rückenmuskel, V-Form' },
  { id: 'lower_back', label: 'Unterer Rücken', group: 'Rücken', hint: 'Rückenstrecker entlang der Wirbelsäule' },
  { id: 'glutes', label: 'Gesäß', group: 'Beine', hint: 'Großer Gesäßmuskel' },
  { id: 'abductors', label: 'Abduktoren', group: 'Beine', hint: 'Hüfte außen, oberer seitlicher Po' },
  { id: 'adductors', label: 'Adduktoren', group: 'Beine', hint: 'Innenseite Oberschenkel' },
  { id: 'quads', label: 'Oberschenkel vorne', group: 'Beine', hint: 'Quadrizeps' },
  { id: 'hamstrings', label: 'Oberschenkel hinten', group: 'Beine', hint: 'Beinbeuger' },
  { id: 'calves', label: 'Waden', group: 'Beine', hint: 'Wadenmuskel' },
] as const;

/** Order and titles of the muscle groups in lists. */
export const MUSCLE_GROUPS = ['Brust', 'Schultern', 'Arme', 'Bauch', 'Rücken', 'Beine'] as const;

export type MuscleId = (typeof MUSCLES)[number]['id'];

const MUSCLE_IDS = new Set<string>(MUSCLES.map((m) => m.id));

export function muscleLabel(id: string): string {
  return MUSCLES.find((m) => m.id === id)?.label ?? id;
}

export function muscleHint(id: string): string {
  return MUSCLES.find((m) => m.id === id)?.hint ?? '';
}

export function muscleGroupOf(id: string): string {
  return MUSCLES.find((m) => m.id === id)?.group ?? 'Sonstige';
}

/** Parses the comma-separated muscle column, ignoring unknown ids. */
export function parseMuscles(value: string | null | undefined): MuscleId[] {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is MuscleId => MUSCLE_IDS.has(s));
}

/**
 * Weekly set counting: a set counts fully for each primary muscle and half
 * for each secondary muscle (e.g. bench press: chest 1, triceps 0.5).
 */
export const SECONDARY_WEIGHT = 0.5;

export type MuscleStatus = 'none' | 'low' | 'ok' | 'good';

/** Traffic-light thresholds in sets per week. */
export const THRESHOLDS = { ok: 5, good: 10 } as const;

export function muscleStatus(sets: number): MuscleStatus {
  if (sets <= 0) return 'none';
  if (sets < THRESHOLDS.ok) return 'low';
  if (sets < THRESHOLDS.good) return 'ok';
  return 'good';
}

export const STATUS_COLORS: Record<Exclude<MuscleStatus, 'none'>, string> = {
  low: '#FF453A',
  ok: '#FFCC00',
  good: '#34C759',
};

export const STATUS_LABELS: Record<MuscleStatus, string> = {
  none: 'nicht trainiert',
  low: `unter ${THRESHOLDS.ok} Sätze`,
  ok: `${THRESHOLDS.ok}–${THRESHOLDS.good - 1} Sätze`,
  good: `${THRESHOLDS.good}+ Sätze`,
};

/** Fallback for exercises the user created before muscles existed. */
export const GROUP_TO_MUSCLE: Record<string, MuscleId> = {
  Brust: 'chest',
  Rücken: 'lats',
  Beine: 'quads',
  Schultern: 'front_delts',
  Arme: 'biceps',
  Bauch: 'abs',
};

/** The old single 'shoulders' muscle (schema v2) becomes these. */
export const LEGACY_SHOULDERS: MuscleId[] = ['front_delts', 'side_delts'];
