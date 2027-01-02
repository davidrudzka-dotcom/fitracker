/** Muscles shown on the body map and counted in the weekly set overview. */
export const MUSCLES = [
  { id: 'chest', label: 'Brust', group: 'Brust' },
  { id: 'shoulders', label: 'Schultern', group: 'Schultern' },
  { id: 'biceps', label: 'Bizeps', group: 'Arme' },
  { id: 'triceps', label: 'Trizeps', group: 'Arme' },
  { id: 'forearms', label: 'Unterarme', group: 'Arme' },
  { id: 'abs', label: 'Bauch', group: 'Bauch' },
  { id: 'traps', label: 'Nacken / oberer Rücken', group: 'Rücken' },
  { id: 'lats', label: 'Latissimus', group: 'Rücken' },
  { id: 'lower_back', label: 'Unterer Rücken', group: 'Rücken' },
  { id: 'glutes', label: 'Gesäß', group: 'Beine' },
  { id: 'quads', label: 'Oberschenkel vorne', group: 'Beine' },
  { id: 'hamstrings', label: 'Oberschenkel hinten', group: 'Beine' },
  { id: 'calves', label: 'Waden', group: 'Beine' },
] as const;

export type MuscleId = (typeof MUSCLES)[number]['id'];

const MUSCLE_IDS = new Set<string>(MUSCLES.map((m) => m.id));

export function muscleLabel(id: string): string {
  return MUSCLES.find((m) => m.id === id)?.label ?? id;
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
  ok: '#FFC400',
  good: '#30C759',
};

export const STATUS_LABELS: Record<MuscleStatus, string> = {
  none: 'nicht trainiert',
  low: `unter ${THRESHOLDS.ok} Sätze`,
  ok: `${THRESHOLDS.ok}–${THRESHOLDS.good - 1} Sätze`,
  good: `${THRESHOLDS.good}+ Sätze`,
};

/** Muscles for the built-in exercises: [name, list group, primary, secondary]. */
export const DEFAULT_EXERCISES: [string, string, MuscleId[], MuscleId[]][] = [
  ['Bankdrücken', 'Brust', ['chest'], ['triceps', 'shoulders']],
  ['Schrägbankdrücken (Kurzhantel)', 'Brust', ['chest'], ['shoulders', 'triceps']],
  ['Butterfly', 'Brust', ['chest'], []],
  ['Dips', 'Brust', ['chest', 'triceps'], ['shoulders']],
  ['Kniebeuge', 'Beine', ['quads', 'glutes'], ['lower_back']],
  ['Beinpresse', 'Beine', ['quads'], ['glutes']],
  ['Ausfallschritte', 'Beine', ['quads', 'glutes'], ['hamstrings']],
  ['Hip Thrust', 'Beine', ['glutes'], ['hamstrings']],
  ['Rumänisches Kreuzheben', 'Beine', ['hamstrings', 'glutes'], ['lower_back']],
  ['Beinstrecker', 'Beine', ['quads'], []],
  ['Beinbeuger', 'Beine', ['hamstrings'], []],
  ['Wadenheben', 'Beine', ['calves'], []],
  ['Kreuzheben', 'Rücken', ['glutes', 'hamstrings', 'lower_back'], ['quads', 'traps', 'forearms']],
  ['Klimmzüge', 'Rücken', ['lats'], ['biceps']],
  ['Latzug', 'Rücken', ['lats'], ['biceps']],
  ['Langhantelrudern', 'Rücken', ['lats', 'traps'], ['biceps', 'lower_back']],
  ['Kabelrudern', 'Rücken', ['lats', 'traps'], ['biceps']],
  ['Shrugs', 'Rücken', ['traps'], ['forearms']],
  ['Rückenstrecker', 'Rücken', ['lower_back'], ['glutes', 'hamstrings']],
  ['Schulterdrücken', 'Schultern', ['shoulders'], ['triceps']],
  ['Seitheben', 'Schultern', ['shoulders'], []],
  ['Face Pulls', 'Schultern', ['shoulders', 'traps'], []],
  ['Bizepscurls', 'Arme', ['biceps'], ['forearms']],
  ['Hammercurls', 'Arme', ['biceps', 'forearms'], []],
  ['Trizepsdrücken am Kabel', 'Arme', ['triceps'], []],
  ['French Press', 'Arme', ['triceps'], []],
  ['Plank', 'Bauch', ['abs'], []],
  ['Crunches am Kabel', 'Bauch', ['abs'], []],
];

/** Fallback for exercises the user created before muscles existed. */
export const GROUP_TO_MUSCLE: Record<string, MuscleId> = {
  Brust: 'chest',
  Rücken: 'lats',
  Beine: 'quads',
  Schultern: 'shoulders',
  Arme: 'biceps',
  Bauch: 'abs',
};
