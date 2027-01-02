import { formatNumber } from '@/lib/format';
import type { MuscleId } from '@/lib/muscles';

/**
 * How an exercise is logged:
 * - weight: kilograms × repetitions (bench press)
 * - bodyweight: repetitions, optional extra weight (pull-ups, push-ups)
 * - time: seconds held, optional extra weight (plank)
 */
export const EXERCISE_KINDS = ['weight', 'bodyweight', 'time'] as const;
export type ExerciseKind = (typeof EXERCISE_KINDS)[number];

export const KIND_INFO: Record<ExerciseKind, { label: string; hint: string }> = {
  weight: { label: 'Gewicht × Wdh.', hint: 'Mit Hantel, Kabel oder Maschine' },
  bodyweight: { label: 'Körpergewicht', hint: 'Wiederholungen, Zusatzgewicht optional' },
  time: { label: 'Zeit', hint: 'Sekunden halten, z. B. Plank' },
};

export function parseKind(value: string | null | undefined): ExerciseKind {
  return (EXERCISE_KINDS as readonly string[]).includes(value ?? '')
    ? (value as ExerciseKind)
    : 'weight';
}

/** 45 → "45 s", 90 → "1:30 min". */
export function formatSeconds(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')} min`;
}

/** "45" → 45 seconds, "1:30" → 90 seconds; NaN if unreadable. */
export function parseSeconds(input: string): number {
  const text = input.trim();
  const clock = text.match(/^(\d+):(\d{1,2})$/);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  return /^\d+$/.test(text) ? Number(text) : NaN;
}

type SetValues = { weight: number; reps: number; seconds: number };

/** One set as text, e.g. "80 kg × 8", "12 Wdh. · +10 kg", "1:30 min". */
export function formatSet(kind: ExerciseKind, set: SetValues): string {
  const extra = set.weight > 0 ? ` · +${formatNumber(set.weight, 2)} kg` : '';
  if (kind === 'time') return formatSeconds(set.seconds) + extra;
  if (kind === 'bodyweight') return `${set.reps} Wdh.${extra}`;
  return `${formatNumber(set.weight, 2)} kg × ${set.reps}`;
}

// --- Built-in exercises ------------------------------------------------------

export type ExerciseDef = {
  name: string;
  group: string;
  primary: MuscleId[];
  secondary: MuscleId[];
  kind: ExerciseKind;
};

const def =
  (kind: ExerciseKind, group: string) =>
  (name: string, primary: MuscleId[], secondary: MuscleId[] = []): ExerciseDef => ({
    name,
    group,
    primary,
    secondary,
    kind,
  });

const chest = def('weight', 'Brust');
const chestBw = def('bodyweight', 'Brust');
const shoulders = def('weight', 'Schultern');
const arms = def('weight', 'Arme');
const armsBw = def('bodyweight', 'Arme');
const armsTime = def('time', 'Arme');
const core = def('weight', 'Bauch');
const coreBw = def('bodyweight', 'Bauch');
const coreTime = def('time', 'Bauch');
const back = def('weight', 'Rücken');
const backBw = def('bodyweight', 'Rücken');
const legs = def('weight', 'Beine');
const legsBw = def('bodyweight', 'Beine');

/**
 * Earlier built-in names that became more specific once variants were added.
 * Sets point at the exercise id, so renaming keeps all logged sets.
 */
export const RENAMED_EXERCISES: [from: string, to: string][] = [
  ['Bankdrücken', 'Bankdrücken (Langhantel)'],
  ['Butterfly', 'Butterfly (Maschine)'],
  ['Schulterdrücken', 'Schulterdrücken (Langhantel)'],
  ['Seitheben', 'Seitheben (Kurzhantel)'],
  ['Bizepscurls', 'Bizepscurls (Langhantel)'],
  ['Latzug', 'Latzug breit'],
  ['Kabelrudern', 'Rudern am Kabel (sitzend)'],
  ['Kniebeuge', 'Kniebeuge (Langhantel)'],
  ['Beinbeuger', 'Beinbeuger liegend'],
  ['Wadenheben', 'Wadenheben stehend'],
];

export const DEFAULT_EXERCISES: ExerciseDef[] = [
  // Brust
  chest('Bankdrücken (Langhantel)', ['chest'], ['front_delts', 'triceps']),
  chest('Kurzhantel-Bankdrücken', ['chest'], ['front_delts', 'triceps']),
  chest('Bankdrücken an der Multipresse', ['chest'], ['front_delts', 'triceps']),
  chest('Schrägbankdrücken (Langhantel)', ['chest'], ['front_delts', 'triceps']),
  chest('Schrägbankdrücken (Kurzhantel)', ['chest'], ['front_delts', 'triceps']),
  chest('Negativbankdrücken', ['chest'], ['triceps', 'front_delts']),
  chest('Brustpresse (Maschine)', ['chest'], ['front_delts', 'triceps']),
  chest('Schräge Brustpresse (Maschine)', ['chest'], ['front_delts', 'triceps']),
  chest('Butterfly (Maschine)', ['chest'], ['front_delts']),
  chest('Kurzhantel-Fliegende', ['chest'], ['front_delts']),
  chest('Cable Crossover', ['chest'], ['front_delts']),
  chest('Kabel-Fliegende von unten', ['chest'], ['front_delts']),
  chest('Pullover (Kurzhantel)', ['chest', 'lats'], ['triceps']),
  chestBw('Dips', ['chest', 'triceps'], ['front_delts']),
  chestBw('Liegestütze', ['chest'], ['front_delts', 'triceps', 'abs']),

  // Schultern
  shoulders('Schulterdrücken (Langhantel)', ['front_delts'], ['side_delts', 'triceps']),
  shoulders('Kurzhantel-Schulterdrücken', ['front_delts'], ['side_delts', 'triceps']),
  shoulders('Schulterpresse (Maschine)', ['front_delts'], ['side_delts', 'triceps']),
  shoulders('Arnold Press', ['front_delts', 'side_delts'], ['triceps']),
  shoulders('Seitheben (Kurzhantel)', ['side_delts'], ['traps']),
  shoulders('Seitheben am Kabel', ['side_delts'], ['traps']),
  shoulders('Seitheben (Maschine)', ['side_delts'], ['traps']),
  shoulders('Frontheben', ['front_delts'], []),
  shoulders('Aufrechtes Rudern', ['side_delts', 'traps'], ['biceps', 'front_delts']),
  shoulders('Vorgebeugtes Seitheben', ['rear_delts'], ['upper_back']),
  shoulders('Reverse Butterfly', ['rear_delts'], ['upper_back']),
  shoulders('Face Pulls', ['rear_delts', 'upper_back'], ['traps']),

  // Arme
  arms('Bizepscurls (Langhantel)', ['biceps'], ['forearms']),
  arms('SZ-Curls', ['biceps'], ['forearms']),
  arms('Kurzhantel-Curls', ['biceps'], ['forearms']),
  arms('Hammercurls', ['biceps', 'forearms'], []),
  arms('Konzentrationscurls', ['biceps'], []),
  arms('Scottcurls', ['biceps'], []),
  arms('Bizepsmaschine', ['biceps'], []),
  arms('Curls am Kabel', ['biceps'], ['forearms']),
  arms('Trizepsdrücken am Kabel', ['triceps'], []),
  arms('Trizepsdrücken mit Seil', ['triceps'], []),
  arms('Überkopf-Trizepsstrecken (Kabel)', ['triceps'], []),
  arms('Überkopf-Trizepsstrecken (Kurzhantel)', ['triceps'], []),
  arms('French Press', ['triceps'], []),
  arms('Trizeps-Kickbacks', ['triceps'], []),
  arms('Trizepsmaschine', ['triceps'], ['chest']),
  arms('Enges Bankdrücken', ['triceps'], ['chest', 'front_delts']),
  armsBw('Bankdips', ['triceps'], ['chest', 'front_delts']),
  arms('Handgelenkcurls', ['forearms'], []),
  arms('Reverse Curls', ['forearms', 'biceps'], []),
  armsTime("Farmer's Walk", ['forearms', 'traps'], ['abs', 'glutes']),

  // Bauch
  coreBw('Crunches', ['abs'], []),
  core('Crunches am Kabel', ['abs'], []),
  core('Bauchmaschine', ['abs'], []),
  coreBw('Sit-ups', ['abs'], []),
  coreBw('Beinheben liegend', ['abs'], []),
  coreBw('Beinheben hängend', ['abs'], ['obliques', 'forearms']),
  coreBw('Ab Roller', ['abs'], ['lats', 'obliques']),
  coreBw('Dead Bug', ['abs'], []),
  coreBw('Fahrrad-Crunches', ['obliques', 'abs'], []),
  coreBw('Russian Twist', ['obliques'], ['abs']),
  core('Holzhacker am Kabel', ['obliques'], ['abs']),
  coreTime('Plank', ['abs'], ['obliques']),
  coreTime('Seitstütz', ['obliques'], ['abs', 'abductors']),
  coreTime('Hollow Hold', ['abs'], []),
  coreTime('Mountain Climbers', ['abs'], ['front_delts', 'quads']),

  // Rücken
  back('Kreuzheben', ['glutes', 'hamstrings', 'lower_back'], ['quads', 'traps', 'upper_back', 'forearms']),
  backBw('Klimmzüge', ['lats'], ['biceps', 'upper_back', 'forearms']),
  backBw('Klimmzüge im Untergriff', ['lats', 'biceps'], ['upper_back', 'forearms']),
  backBw('Rudern am Körper (Inverted Rows)', ['upper_back', 'lats'], ['biceps', 'rear_delts']),
  back('Latzug breit', ['lats'], ['biceps', 'upper_back']),
  back('Latzug eng', ['lats'], ['biceps', 'upper_back']),
  back('Überzüge am Kabel', ['lats'], ['triceps']),
  back('Langhantelrudern', ['lats', 'upper_back'], ['rear_delts', 'biceps', 'lower_back']),
  back('Kurzhantelrudern', ['lats', 'upper_back'], ['rear_delts', 'biceps']),
  back('T-Bar-Rudern', ['upper_back', 'lats'], ['rear_delts', 'biceps', 'lower_back']),
  back('Rudern am Kabel (sitzend)', ['upper_back', 'lats'], ['rear_delts', 'biceps']),
  back('Rudermaschine', ['upper_back', 'lats'], ['rear_delts', 'biceps']),
  back('Shrugs', ['traps'], ['forearms']),
  backBw('Rückenstrecker', ['lower_back'], ['glutes', 'hamstrings']),
  back('Good Mornings', ['hamstrings', 'lower_back'], ['glutes']),
  backBw('Superman', ['lower_back'], ['glutes']),

  // Beine
  legs('Kniebeuge (Langhantel)', ['quads', 'glutes'], ['adductors', 'lower_back']),
  legs('Frontkniebeuge', ['quads'], ['glutes', 'abs', 'upper_back']),
  legs('Kniebeuge an der Multipresse', ['quads', 'glutes'], ['adductors']),
  legs('Goblet Squat', ['quads', 'glutes'], ['adductors', 'abs']),
  legs('Hackenschmidt-Kniebeuge', ['quads'], ['glutes', 'adductors']),
  legs('Beinpresse', ['quads'], ['glutes', 'adductors']),
  legs('Ausfallschritte', ['quads', 'glutes'], ['adductors', 'hamstrings']),
  legs('Bulgarische Kniebeuge', ['quads', 'glutes'], ['adductors', 'hamstrings']),
  legs('Step-ups', ['quads', 'glutes'], ['hamstrings']),
  legs('Beinstrecker', ['quads'], []),
  legs('Beinbeuger liegend', ['hamstrings'], ['calves']),
  legs('Beinbeuger sitzend', ['hamstrings'], []),
  legs('Rumänisches Kreuzheben', ['hamstrings', 'glutes'], ['lower_back', 'adductors']),
  legs('Hip Thrust', ['glutes'], ['hamstrings', 'abductors']),
  legsBw('Glute Bridge', ['glutes'], ['hamstrings']),
  legs('Gesäß-Kickbacks am Kabel', ['glutes'], ['hamstrings']),
  legs('Adduktorenmaschine', ['adductors'], []),
  legs('Abduktorenmaschine', ['abductors'], ['glutes']),
  legs('Wadenheben stehend', ['calves'], []),
  legs('Wadenheben sitzend', ['calves'], []),
  legs('Wadenheben an der Beinpresse', ['calves'], []),
];
