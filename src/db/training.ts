import type { SQLiteDatabase } from 'expo-sqlite';

import type { ExerciseKind } from '@/lib/exercises';
import { addDays, estimateOneRepMax, fromDayKey, weekStartKey } from '@/lib/format';
import {
  muscleGroupOf,
  parseMuscles,
  SECONDARY_WEIGHT,
  type MuscleId,
} from '@/lib/muscles';

export type Exercise = {
  id: number;
  name: string;
  muscle_group: string;
  /** Comma-separated muscle ids, see src/lib/muscles.ts. */
  primary_muscles: string;
  secondary_muscles: string;
  /** How sets are logged: weight × reps, bodyweight reps, or seconds. */
  kind: ExerciseKind;
};

const EXERCISE_COLUMNS = 'id, name, muscle_group, primary_muscles, secondary_muscles, kind';

export type Workout = {
  id: number;
  started_at: string;
  ended_at: string | null;
  note: string | null;
};

export type WorkoutSummary = Workout & {
  exercise_count: number;
  set_count: number;
  volume: number;
  exercise_names: string | null;
};

export type WorkoutSet = {
  id: number;
  workout_id: number;
  exercise_id: number;
  /** Kilograms; for bodyweight and timed exercises the extra weight (0 = none). */
  weight: number;
  reps: number;
  /** Duration of a timed set (kind 'time'), else 0. */
  seconds: number;
  created_at: string;
};

export type SetValues = Pick<WorkoutSet, 'weight' | 'reps' | 'seconds'>;

export type ExerciseProgressPoint = {
  workout_id: number;
  started_at: string;
  best_weight: number;
  best_e1rm: number;
  volume: number;
  best_reps: number;
  total_reps: number;
  best_seconds: number;
  total_seconds: number;
};

export type ExerciseStats = Exercise & {
  workout_count: number;
  best_weight: number | null;
  best_reps: number | null;
  best_seconds: number | null;
  last_trained: string | null;
};

// --- Exercises ---------------------------------------------------------------

export function listExercises(db: SQLiteDatabase) {
  return db.getAllAsync<Exercise>(
    `SELECT ${EXERCISE_COLUMNS} FROM exercises ORDER BY muscle_group, name`
  );
}

export function getExercise(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Exercise>(`SELECT ${EXERCISE_COLUMNS} FROM exercises WHERE id = ?`, id);
}

/** Creates a custom exercise; its list group follows the first primary muscle. */
export async function createExercise(
  db: SQLiteDatabase,
  name: string,
  primary: MuscleId[],
  secondary: MuscleId[],
  kind: ExerciseKind = 'weight'
): Promise<Exercise> {
  const group = primary.length ? muscleGroupOf(primary[0]) : 'Sonstige';
  const result = await db.runAsync(
    'INSERT INTO exercises (name, muscle_group, primary_muscles, secondary_muscles, kind) VALUES (?, ?, ?, ?, ?)',
    name.trim(),
    group,
    primary.join(','),
    secondary.join(','),
    kind
  );
  return {
    id: result.lastInsertRowId,
    name: name.trim(),
    muscle_group: group,
    primary_muscles: primary.join(','),
    secondary_muscles: secondary.join(','),
    kind,
  };
}

/** Changes an exercise's muscles (also for past sets) and how it is logged. */
export async function updateExercise(
  db: SQLiteDatabase,
  id: number,
  changes: { primary: MuscleId[]; secondary: MuscleId[]; kind: ExerciseKind }
) {
  await db.runAsync(
    'UPDATE exercises SET primary_muscles = ?, secondary_muscles = ?, kind = ? WHERE id = ?',
    changes.primary.join(','),
    changes.secondary.join(','),
    changes.kind,
    id
  );
}

/** Exercises that train the given muscle, primary ones first. */
export async function listExercisesForMuscle(db: SQLiteDatabase, muscle: MuscleId) {
  const all = await listExercises(db);
  const primary = all.filter((e) => parseMuscles(e.primary_muscles).includes(muscle));
  const secondary = all.filter(
    (e) =>
      !primary.includes(e) && parseMuscles(e.secondary_muscles).includes(muscle)
  );
  return { primary, secondary };
}

export function listExerciseStats(db: SQLiteDatabase) {
  return db.getAllAsync<ExerciseStats>(`
    SELECT e.id, e.name, e.muscle_group, e.primary_muscles, e.secondary_muscles, e.kind,
           COUNT(DISTINCT s.workout_id) AS workout_count,
           MAX(s.weight) AS best_weight,
           MAX(s.reps) AS best_reps,
           MAX(s.seconds) AS best_seconds,
           MAX(w.started_at) AS last_trained
    FROM exercises e
    JOIN sets s ON s.exercise_id = e.id
    JOIN workouts w ON w.id = s.workout_id
    GROUP BY e.id
    ORDER BY last_trained DESC
  `);
}

// --- Workouts ----------------------------------------------------------------

export async function startWorkout(db: SQLiteDatabase) {
  const result = await db.runAsync(
    'INSERT INTO workouts (started_at) VALUES (?)',
    new Date().toISOString()
  );
  return result.lastInsertRowId;
}

/** The workout of a local calendar day (YYYY-MM-DD), if one exists. */
export function getWorkoutForDay(db: SQLiteDatabase, day: string) {
  return db.getFirstAsync<Workout>(
    'SELECT * FROM workouts WHERE started_at >= ? AND started_at < ? ORDER BY started_at DESC LIMIT 1',
    fromDayKey(day).toISOString(),
    fromDayKey(addDays(day, 1)).toISOString()
  );
}

export function getWorkout(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Workout>('SELECT * FROM workouts WHERE id = ?', id);
}

export async function deleteWorkout(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM workouts WHERE id = ?', id);
}

export function listWorkouts(db: SQLiteDatabase, limit = 50) {
  return db.getAllAsync<WorkoutSummary>(
    `
    SELECT w.*,
           COUNT(DISTINCT s.exercise_id) AS exercise_count,
           COUNT(s.id) AS set_count,
           COALESCE(SUM(CASE WHEN e.kind = 'weight' THEN s.weight * s.reps END), 0) AS volume,
           (SELECT GROUP_CONCAT(name, ', ') FROM (
              SELECT DISTINCT e.name FROM sets s2
              JOIN exercises e ON e.id = s2.exercise_id
              WHERE s2.workout_id = w.id
           )) AS exercise_names
    FROM workouts w
    LEFT JOIN sets s ON s.workout_id = w.id
    LEFT JOIN exercises e ON e.id = s.exercise_id
    GROUP BY w.id
    ORDER BY w.started_at DESC
    LIMIT ?
  `,
    limit
  );
}

// --- Sets --------------------------------------------------------------------

export function listSets(db: SQLiteDatabase, workoutId: number) {
  return db.getAllAsync<WorkoutSet>(
    'SELECT * FROM sets WHERE workout_id = ? ORDER BY created_at, id',
    workoutId
  );
}

export async function addSet(
  db: SQLiteDatabase,
  workoutId: number,
  exerciseId: number,
  values: SetValues
) {
  await db.runAsync(
    'INSERT INTO sets (workout_id, exercise_id, weight, reps, seconds, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    workoutId,
    exerciseId,
    values.weight,
    values.reps,
    values.seconds,
    new Date().toISOString()
  );
}

export async function deleteSet(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM sets WHERE id = ?', id);
}

/** Sets of the most recent earlier workout for this exercise, to show "last time". */
export function getPreviousSets(db: SQLiteDatabase, exerciseId: number, beforeWorkoutId: number) {
  return db.getAllAsync<WorkoutSet>(
    `
    SELECT * FROM sets WHERE exercise_id = ? AND workout_id = (
      SELECT s.workout_id FROM sets s
      JOIN workouts w ON w.id = s.workout_id
      WHERE s.exercise_id = ? AND s.workout_id != ?
      ORDER BY w.started_at DESC LIMIT 1
    ) ORDER BY created_at, id
  `,
    exerciseId,
    exerciseId,
    beforeWorkoutId
  );
}

// --- Progress ----------------------------------------------------------------

export async function getExerciseProgress(db: SQLiteDatabase, exerciseId: number) {
  const rows = await db.getAllAsync<{
    workout_id: number;
    started_at: string;
    weight: number;
    reps: number;
    seconds: number;
  }>(
    `
    SELECT s.workout_id, w.started_at, s.weight, s.reps, s.seconds
    FROM sets s JOIN workouts w ON w.id = s.workout_id
    WHERE s.exercise_id = ?
    ORDER BY w.started_at, s.id
  `,
    exerciseId
  );

  const byWorkout = new Map<number, ExerciseProgressPoint>();
  for (const row of rows) {
    const point = byWorkout.get(row.workout_id) ?? {
      workout_id: row.workout_id,
      started_at: row.started_at,
      best_weight: 0,
      best_e1rm: 0,
      volume: 0,
      best_reps: 0,
      total_reps: 0,
      best_seconds: 0,
      total_seconds: 0,
    };
    point.best_weight = Math.max(point.best_weight, row.weight);
    point.best_e1rm = Math.max(point.best_e1rm, estimateOneRepMax(row.weight, row.reps));
    point.volume += row.weight * row.reps;
    point.best_reps = Math.max(point.best_reps, row.reps);
    point.total_reps += row.reps;
    point.best_seconds = Math.max(point.best_seconds, row.seconds);
    point.total_seconds += row.seconds;
    byWorkout.set(row.workout_id, point);
  }
  return [...byWorkout.values()];
}

// --- Muscles per week --------------------------------------------------------

export type MuscleCounts = Partial<Record<MuscleId, number>>;

export type MuscleWeeks = {
  /** Week start keys (Mondays, YYYY-MM-DD), oldest first. */
  weeks: string[];
  counts: Record<string, MuscleCounts>;
  /** Logged sets per week (each set once). */
  totals: Record<string, number>;
};

/**
 * Sets per muscle for each of the last `weeks` calendar weeks (this week
 * included). Primary muscles count 1 per set, secondary ones SECONDARY_WEIGHT.
 */
export async function getMuscleSetsByWeek(db: SQLiteDatabase, weeks: number): Promise<MuscleWeeks> {
  const current = weekStartKey(new Date());
  const keys = Array.from({ length: weeks }, (_, i) => addDays(current, -7 * (weeks - 1 - i)));
  const counts: Record<string, MuscleCounts> = Object.fromEntries(keys.map((k) => [k, {}]));
  const totals: Record<string, number> = Object.fromEntries(keys.map((k) => [k, 0]));

  const rows = await db.getAllAsync<{
    started_at: string;
    primary_muscles: string;
    secondary_muscles: string;
  }>(
    `
    SELECT w.started_at, e.primary_muscles, e.secondary_muscles
    FROM sets s
    JOIN workouts w ON w.id = s.workout_id
    JOIN exercises e ON e.id = s.exercise_id
    WHERE w.started_at >= ?
  `,
    fromDayKey(keys[0]).toISOString()
  );

  for (const row of rows) {
    const key = weekStartKey(new Date(row.started_at));
    const week = counts[key];
    if (!week) continue;
    totals[key] += 1;
    for (const m of parseMuscles(row.primary_muscles)) week[m] = (week[m] ?? 0) + 1;
    for (const m of parseMuscles(row.secondary_muscles)) {
      week[m] = (week[m] ?? 0) + SECONDARY_WEIGHT;
    }
  }
  return { weeks: keys, counts, totals };
}
