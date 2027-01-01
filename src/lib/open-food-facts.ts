import type { NewFood } from '@/db/nutrition';

/**
 * Open Food Facts asks every app to identify itself with a User-Agent.
 * See https://openfoodfacts.github.io/openfoodfacts-server/api/
 */
const USER_AGENT = 'FitTracker/1.0 (private iOS app)';

const FIELDS = 'code,product_name,product_name_de,brands,nutriments';

type OffNutriments = {
  'energy-kcal_100g'?: number;
  'energy-kj_100g'?: number;
  proteins_100g?: number;
  carbohydrates_100g?: number;
  fat_100g?: number;
};

type OffProduct = {
  code?: string;
  product_name?: string;
  product_name_de?: string;
  brands?: string | string[];
  nutriments?: OffNutriments;
};

function cleanBrand(brands: OffProduct['brands']): string | null {
  const first = Array.isArray(brands) ? brands[0] : brands?.split(',')[0];
  if (!first) return null;
  // The search API returns tags such as "xx:k-classic".
  return first.replace(/^[a-z]{2}:/, '').replace(/-/g, ' ').trim() || null;
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

function toFood(product: OffProduct, fallbackBarcode?: string): NewFood | null {
  const name = (product.product_name_de || product.product_name || '').trim();
  const n = product.nutriments;
  if (!name || !n) return null;

  const kcal = n['energy-kcal_100g'] ?? (n['energy-kj_100g'] ? n['energy-kj_100g'] / 4.184 : undefined);
  if (kcal === undefined) return null;

  return {
    name,
    brand: cleanBrand(product.brands),
    barcode: product.code ?? fallbackBarcode ?? null,
    kcal: Math.round(kcal),
    protein: round1(n.proteins_100g ?? 0),
    carbs: round1(n.carbohydrates_100g ?? 0),
    fat: round1(n.fat_100g ?? 0),
  };
}

export async function searchFoods(query: string, signal?: AbortSignal): Promise<NewFood[]> {
  const url =
    'https://search.openfoodfacts.org/search?' +
    new URLSearchParams({ q: query, page_size: '25', fields: FIELDS, langs: 'de' }).toString();
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal });
  if (!res.ok) throw new Error(`Suche fehlgeschlagen (${res.status})`);
  const data = (await res.json()) as { hits?: OffProduct[] };
  return (data.hits ?? []).map((p) => toFood(p)).filter((f): f is NewFood => f !== null);
}

/** Returns null when the product is unknown or has no nutrition data. */
export async function lookupBarcode(barcode: string): Promise<NewFood | null> {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}?fields=${FIELDS}`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Abfrage fehlgeschlagen (${res.status})`);
  const data = (await res.json()) as { status?: number; product?: OffProduct };
  if (!data.product) return null;
  return toFood(data.product, barcode);
}
