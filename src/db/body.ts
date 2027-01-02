import type { SQLiteDatabase } from 'expo-sqlite';

export type BodyWeight = { id: number; day: string; weight: number };

/** Most recent entries first. */
export function listBodyWeights(db: SQLiteDatabase, limit = 365) {
  return db.getAllAsync<BodyWeight>(
    'SELECT id, day, weight FROM body_weights ORDER BY day DESC LIMIT ?',
    limit
  );
}

/** One entry per day: saving again on the same day replaces the value. */
export async function saveBodyWeight(db: SQLiteDatabase, day: string, weight: number) {
  await db.runAsync(
    'INSERT INTO body_weights (day, weight) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET weight = excluded.weight',
    day,
    weight
  );
}

export async function deleteBodyWeight(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM body_weights WHERE id = ?', id);
}
