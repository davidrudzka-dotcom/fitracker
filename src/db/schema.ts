import type { SQLiteDatabase } from 'expo-sqlite';

const SCHEMA_VERSION = 1;

const DEFAULT_EXERCISES: [string, string][] = [
  ['Bankdrücken', 'Brust'],
  ['Schrägbankdrücken (Kurzhantel)', 'Brust'],
  ['Butterfly', 'Brust'],
  ['Dips', 'Brust'],
  ['Kniebeuge', 'Beine'],
  ['Beinpresse', 'Beine'],
  ['Rumänisches Kreuzheben', 'Beine'],
  ['Beinstrecker', 'Beine'],
  ['Beinbeuger', 'Beine'],
  ['Wadenheben', 'Beine'],
  ['Kreuzheben', 'Rücken'],
  ['Klimmzüge', 'Rücken'],
  ['Latzug', 'Rücken'],
  ['Langhantelrudern', 'Rücken'],
  ['Kabelrudern', 'Rücken'],
  ['Schulterdrücken', 'Schultern'],
  ['Seitheben', 'Schultern'],
  ['Face Pulls', 'Schultern'],
  ['Bizepscurls', 'Arme'],
  ['Hammercurls', 'Arme'],
  ['Trizepsdrücken am Kabel', 'Arme'],
  ['French Press', 'Arme'],
  ['Plank', 'Bauch'],
  ['Crunches am Kabel', 'Bauch'],
];

/** Runs once before any screen renders (SQLiteProvider onInit). */
export async function migrateDatabase(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (row === null) throw new Error('Datenbankversion konnte nicht gelesen werden');
  const version = row.user_version;
  if (version > SCHEMA_VERSION) throw new Error('Datenbank ist neuer als diese App-Version');
  if (version === SCHEMA_VERSION) return;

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
      for (const [name, group] of DEFAULT_EXERCISES) {
        await db.runAsync('INSERT INTO exercises (name, muscle_group) VALUES (?, ?)', name, group);
      }
    }
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
