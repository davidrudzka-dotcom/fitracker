import type { SQLiteDatabase } from 'expo-sqlite';

import { DEFAULT_EXERCISES, RENAMED_EXERCISES } from '@/lib/exercises';
import { GROUP_TO_MUSCLE, LEGACY_SHOULDERS } from '@/lib/muscles';

const SCHEMA_VERSION = 4;

/** Runs once before any screen renders (SQLiteProvider onInit). */
export async function migrateDatabase(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (row === null) throw new Error('Datenbankversion konnte nicht gelesen werden');
  const version = row.user_version;
  if (version > SCHEMA_VERSION) throw new Error('Datenbank ist neuer als diese App-Version');
  if (version === SCHEMA_VERSION) return;

  // Schema changes and the version bump share one transaction, so a failure
  // rolls back everything and leaves the existing data untouched.
  await db.withTransactionAsync(async () => {
    if (version < 1) {
      await db.execAsync(`
        CREATE TABLE exercises (
          id INTEGER PRIMARY KEY NOT NULL,
          name TEXT NOT NULL UNIQUE COLLATE NOCASE,
          muscle_group TEXT NOT NULL DEFAULT 'Sonstige'
        );
        CREATE TABLE workouts (
          id INTEGER PRIMARY KEY NOT NULL,
          started_at TEXT NOT NULL,
          ended_at TEXT,
          note TEXT
        );
        CREATE TABLE sets (
          id INTEGER PRIMARY KEY NOT NULL,
          workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
          exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
          weight REAL NOT NULL,
          reps INTEGER NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX sets_workout ON sets(workout_id);
        CREATE INDEX sets_exercise ON sets(exercise_id);

        CREATE TABLE foods (
          id INTEGER PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          brand TEXT,
          barcode TEXT UNIQUE,
          kcal REAL NOT NULL,
          protein REAL NOT NULL,
          carbs REAL NOT NULL,
          fat REAL NOT NULL,
          last_used_at TEXT
        );
        CREATE TABLE food_entries (
          id INTEGER PRIMARY KEY NOT NULL,
          day TEXT NOT NULL,
          meal TEXT NOT NULL,
          food_id INTEGER NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
          grams REAL NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX food_entries_day ON food_entries(day);

        CREATE TABLE settings (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
      `);
    }

    if (version >= 1 && version < 4) {
      // More specific names for built-in exercises that got variants. Done
      // first, so the steps below find them under their new names. A name the
      // user already uses for an own exercise is left alone (OR IGNORE).
      for (const [from, to] of RENAMED_EXERCISES) {
        await db.runAsync('UPDATE OR IGNORE exercises SET name = ? WHERE name = ?', to, from);
      }
    }

    if (version < 2) {
      await db.execAsync(`
        ALTER TABLE exercises ADD COLUMN primary_muscles TEXT NOT NULL DEFAULT '';
        ALTER TABLE exercises ADD COLUMN secondary_muscles TEXT NOT NULL DEFAULT '';

        CREATE TABLE body_weights (
          id INTEGER PRIMARY KEY NOT NULL,
          day TEXT NOT NULL UNIQUE,
          weight REAL NOT NULL
        );

        CREATE TABLE meal_templates (
          id INTEGER PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE meal_template_items (
          id INTEGER PRIMARY KEY NOT NULL,
          template_id INTEGER NOT NULL REFERENCES meal_templates(id) ON DELETE CASCADE,
          food_id INTEGER NOT NULL REFERENCES foods(id) ON DELETE CASCADE,
          grams REAL NOT NULL
        );
        CREATE INDEX meal_template_items_template ON meal_template_items(template_id);
      `);

      // Built-in exercises: add missing ones, then fill in their muscles.
      for (const { name, group, primary, secondary } of DEFAULT_EXERCISES) {
        await db.runAsync(
          'INSERT OR IGNORE INTO exercises (name, muscle_group) VALUES (?, ?)',
          name,
          group
        );
        await db.runAsync(
          "UPDATE exercises SET primary_muscles = ?, secondary_muscles = ? WHERE name = ? AND primary_muscles = ''",
          primary.join(','),
          secondary.join(','),
          name
        );
      }
      // Exercises the user created earlier: derive a muscle from their list group.
      for (const [group, muscle] of Object.entries(GROUP_TO_MUSCLE)) {
        await db.runAsync(
          "UPDATE exercises SET primary_muscles = ? WHERE muscle_group = ? AND primary_muscles = ''",
          muscle,
          group
        );
      }
    }

    if (version < 3) {
      // Finer muscle model. Built-in exercises get the new, more precise
      // assignment (muscles could not be edited before, so nothing is lost);
      // new built-in exercises are added.
      for (const { name, group, primary, secondary } of DEFAULT_EXERCISES) {
        await db.runAsync(
          'INSERT OR IGNORE INTO exercises (name, muscle_group) VALUES (?, ?)',
          name,
          group
        );
        await db.runAsync(
          'UPDATE exercises SET primary_muscles = ?, secondary_muscles = ? WHERE name = ?',
          primary.join(','),
          secondary.join(','),
          name
        );
      }
      // Custom exercises: the old 'shoulders' becomes front + side delts.
      const legacy = await db.getAllAsync<{
        id: number;
        primary_muscles: string;
        secondary_muscles: string;
      }>(
        "SELECT id, primary_muscles, secondary_muscles FROM exercises WHERE primary_muscles LIKE '%shoulders%' OR secondary_muscles LIKE '%shoulders%'"
      );
      const convert = (value: string) => [
        ...new Set(
          value
            .split(',')
            .filter(Boolean)
            .flatMap((m) => (m === 'shoulders' ? LEGACY_SHOULDERS : [m]))
        ),
      ];
      for (const row of legacy) {
        const primary = convert(row.primary_muscles);
        const secondary = convert(row.secondary_muscles).filter((m) => !primary.includes(m));
        await db.runAsync(
          'UPDATE exercises SET primary_muscles = ?, secondary_muscles = ? WHERE id = ?',
          primary.join(','),
          secondary.join(','),
          row.id
        );
      }
    }

    if (version < 4) {
      // How an exercise is logged (weight × reps, bodyweight reps, or time),
      // and a duration for timed sets.
      await db.execAsync(`
        ALTER TABLE exercises ADD COLUMN kind TEXT NOT NULL DEFAULT 'weight';
        ALTER TABLE sets ADD COLUMN seconds INTEGER NOT NULL DEFAULT 0;
      `);
      // New built-in exercises are added; muscles of existing ones stay as the
      // user may have adjusted them. The kind is new, so it is set for all.
      for (const { name, group, primary, secondary, kind } of DEFAULT_EXERCISES) {
        await db.runAsync(
          'INSERT OR IGNORE INTO exercises (name, muscle_group, primary_muscles, secondary_muscles, kind) VALUES (?, ?, ?, ?, ?)',
          name,
          group,
          primary.join(','),
          secondary.join(','),
          kind
        );
        await db.runAsync('UPDATE exercises SET kind = ? WHERE name = ?', kind, name);
      }
      // Timed exercises logged before (e.g. Plank): the repetitions field held
      // the seconds, so move it over.
      await db.runAsync(`
        UPDATE sets SET seconds = reps, reps = 0
        WHERE seconds = 0 AND exercise_id IN (SELECT id FROM exercises WHERE kind = 'time')
      `);
    }

    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
