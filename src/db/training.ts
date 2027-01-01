import type { SQLiteDatabase } from 'expo-sqlite';

import { estimateOneRepMax } from '@/lib/format';

export type Exercise = { id: number; name: string; muscle_group: string };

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
  weight: number;
  reps: number;
  created_at: string;
};

export type ExerciseProgressPoint = {
  workout_id: number;
  started_at: string;
  best_weight: number;
  best_e1rm: number;
  volume: number;
};

export type ExerciseStats = Exercise & {
  workout_count: number;
  best_weight: number | null;
  last_trained: string | null;
};

// --- Exercises ---------------------------------------------------------------

export function listExercises(db: SQLiteDatabase) {
  return db.getAllAsync<Exercise>(
    'SELECT id, name, muscle_group FROM exercises ORDER BY muscle_group, name'
  );
}

export function getExercise(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Exercise>('SELECT id, name, muscle_group FROM exercises WHERE id = ?', id);
}

export async function createExercise(db: SQLiteDatabase, name: string, muscleGroup: string) {
  const result = await db.runAsync(
    'INSERT INTO exercises (name, muscle_group) VALUES (?, ?)',
    name.trim(),
    muscleGroup
  );
  return result.lastInsertRowId;
}

export function listExerciseStats(db: SQLiteDatabase) {
  return db.getAllAsync<ExerciseStats>(`
    SELECT e.id, e.name, e.muscle_group,
           COUNT(DISTINCT s.workout_id) AS workout_count,
           MAX(s.weight) AS best_weight,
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

export function getActiveWorkout(db: SQLiteDatabase) {
  return db.getFirstAsync<Workout>(
    'SELECT * FROM workouts WHERE ended_at IS NULL ORDER BY started_at DESC LIMIT 1'
  );
}

export function getWorkout(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Workout>('SELECT * FROM workouts WHERE id = ?', id);
}

export async function finishWorkout(db: SQLiteDatabase, id: number) {
  await db.runAsync('UPDATE workouts SET ended_at = ? WHERE id = ?', new Date().toISOString(), id);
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
           COALESCE(SUM(s.weight * s.reps), 0) AS volume,
           (SELECT GROUP_CONCAT(name, ', ') FROM (
              SELECT DISTINCT e.name FROM sets s2
              JOIN exercises e ON e.id = s2.exercise_id
              WHERE s2.workout_id = w.id
           )) AS exercise_names
    FROM workouts w
    LEFT JOIN sets s ON s.workout_id = w.id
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
  weight: number,
  reps: number
) {
  await db.runAsync(
    'INSERT INTO sets (workout_id, exercise_id, weight, reps, created_at) VALUES (?, ?, ?, ?, ?)',
    workoutId,
    exerciseId,
    weight,
    reps,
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
  }>(
    `
    SELECT s.workout_id, w.started_at, s.weight, s.reps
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
    };
    point.best_weight = Math.max(point.best_weight, row.weight);
    point.best_e1rm = Math.max(point.best_e1rm, estimateOneRepMax(row.weight, row.reps));
    point.volume += row.weight * row.reps;
    byWorkout.set(row.workout_id, point);
  }
  return [...byWorkout.values()];
}
