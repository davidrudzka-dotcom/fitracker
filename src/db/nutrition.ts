import type { SQLiteDatabase } from 'expo-sqlite';

export const MEALS = ['Frühstück', 'Mittagessen', 'Abendessen', 'Snacks'] as const;
export type Meal = (typeof MEALS)[number];

/** Nutrition values are always stored per 100 g. */
export type Food = {
  id: number;
  name: string;
  brand: string | null;
  barcode: string | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type NewFood = Omit<Food, 'id'>;

export type FoodEntry = {
  id: number;
  day: string;
  meal: Meal;
  grams: number;
  food_id: number;
  name: string;
  brand: string | null;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type Totals = { kcal: number; protein: number; carbs: number; fat: number };

export type Goals = Totals;

export const DEFAULT_GOALS: Goals = { kcal: 2500, protein: 160, carbs: 280, fat: 80 };

// --- Foods -------------------------------------------------------------------

/** Inserts the food, or updates the stored copy if the barcode is already known. */
export async function saveFood(db: SQLiteDatabase, food: NewFood): Promise<number> {
  if (food.barcode) {
    const existing = await db.getFirstAsync<{ id: number }>(
      'SELECT id FROM foods WHERE barcode = ?',
      food.barcode
    );
    if (existing) {
      await db.runAsync(
        'UPDATE foods SET name = ?, brand = ?, kcal = ?, protein = ?, carbs = ?, fat = ? WHERE id = ?',
        food.name,
        food.brand,
        food.kcal,
        food.protein,
        food.carbs,
        food.fat,
        existing.id
      );
      return existing.id;
    }
  }
  const result = await db.runAsync(
    'INSERT INTO foods (name, brand, barcode, kcal, protein, carbs, fat) VALUES (?, ?, ?, ?, ?, ?, ?)',
    food.name,
    food.brand,
    food.barcode,
    food.kcal,
    food.protein,
    food.carbs,
    food.fat
  );
  return result.lastInsertRowId;
}

export function getFood(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Food>('SELECT * FROM foods WHERE id = ?', id);
}

export function getFoodByBarcode(db: SQLiteDatabase, barcode: string) {
  return db.getFirstAsync<Food>('SELECT * FROM foods WHERE barcode = ?', barcode);
}

/** Recently used foods, optionally filtered by name. */
export function searchLocalFoods(db: SQLiteDatabase, query: string, limit = 30) {
  const like = `%${query.trim()}%`;
  return db.getAllAsync<Food>(
    `
    SELECT * FROM foods
    WHERE last_used_at IS NOT NULL AND (name LIKE ? OR brand LIKE ?)
    ORDER BY last_used_at DESC
    LIMIT ?
  `,
    like,
    like,
    limit
  );
}

// --- Diary entries -----------------------------------------------------------

export async function addEntry(
  db: SQLiteDatabase,
  day: string,
  meal: Meal,
  foodId: number,
  grams: number
) {
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO food_entries (day, meal, food_id, grams, created_at) VALUES (?, ?, ?, ?, ?)',
      day,
      meal,
      foodId,
      grams,
      now
    );
    await db.runAsync('UPDATE foods SET last_used_at = ? WHERE id = ?', now, foodId);
  });
}

export async function deleteEntry(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM food_entries WHERE id = ?', id);
}

export function listEntries(db: SQLiteDatabase, day: string) {
  return db.getAllAsync<FoodEntry>(
    `
    SELECT fe.id, fe.day, fe.meal, fe.grams, fe.food_id,
           f.name, f.brand,
           f.kcal * fe.grams / 100 AS kcal,
           f.protein * fe.grams / 100 AS protein,
           f.carbs * fe.grams / 100 AS carbs,
           f.fat * fe.grams / 100 AS fat
    FROM food_entries fe JOIN foods f ON f.id = fe.food_id
    WHERE fe.day = ?
    ORDER BY fe.created_at
  `,
    day
  );
}

export function sumTotals(entries: Totals[]): Totals {
  return entries.reduce(
    (acc, e) => ({
      kcal: acc.kcal + e.kcal,
      protein: acc.protein + e.protein,
      carbs: acc.carbs + e.carbs,
      fat: acc.fat + e.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

/** Daily totals for every day in [fromDay, toDay] that has entries. */
export function dailyTotals(db: SQLiteDatabase, fromDay: string, toDay: string) {
  return db.getAllAsync<Totals & { day: string }>(
    `
    SELECT fe.day,
           SUM(f.kcal * fe.grams / 100) AS kcal,
           SUM(f.protein * fe.grams / 100) AS protein,
           SUM(f.carbs * fe.grams / 100) AS carbs,
           SUM(f.fat * fe.grams / 100) AS fat
    FROM food_entries fe JOIN foods f ON f.id = fe.food_id
    WHERE fe.day BETWEEN ? AND ?
    GROUP BY fe.day
    ORDER BY fe.day
  `,
    fromDay,
    toDay
  );
}

// --- Goals -------------------------------------------------------------------

export async function getGoals(db: SQLiteDatabase): Promise<Goals> {
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'goals'"
  );
  if (!row) return DEFAULT_GOALS;
  return { ...DEFAULT_GOALS, ...(JSON.parse(row.value) as Partial<Goals>) };
}

export async function saveGoals(db: SQLiteDatabase, goals: Goals) {
  await db.runAsync(
    "INSERT INTO settings (key, value) VALUES ('goals', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    JSON.stringify(goals)
  );
}
