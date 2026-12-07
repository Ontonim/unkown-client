import type { ProductQuery, ProductSort, SalesRange, UnitValueRange } from "@/types/browse";
import type { Plan } from "@/types/investment";
import { countryName } from "@/lib/api/mappers";

/**
 * Explore's filters live in the URL (?plan=low_risk&sort=newest), so Back
 * works and a filtered list can be shared. These turn the URL into a query
 * and back, keeping only values the API accepts.
 */

export const SORTS: Array<{ id: ProductSort; label: string }> = [
  { id: "ending_soon", label: "Ending soon" },
  { id: "highest_estimate", label: "Highest estimate" },
  { id: "most_funded", label: "Most funded" },
  { id: "newest", label: "Newest" },
];
export const DEFAULT_SORT: ProductSort = "ending_soon";

export const PLANS: Array<{ id: Plan; label: string }> = [
  { id: "low_risk", label: "Low risk" },
  { id: "high_risk", label: "High risk" },
];

export const UNIT_VALUE_RANGES: UnitValueRange[] = ["1D", "7D", "1M", "6M", "ALL"];
export const SALES_RANGES: SalesRange[] = ["30D", "6M", "12M"];

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;
export const isSlug = (v: unknown): v is string => typeof v === "string" && SLUG.test(v);

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const pick = <T extends string>(v: string | undefined, allowed: readonly T[]) =>
  allowed.includes(v as T) ? (v as T) : undefined;

/** From Next.js searchParams to a clean query. Unknown values are dropped. */
export function parseProductQuery(params: Record<string, string | string[] | undefined>): ProductQuery {
  const q = one(params.q)?.slice(0, 100);
  const category = one(params.category);
  const country = one(params.country)?.toUpperCase();
  return {
    ...(q ? { q } : {}),
    ...(category && /^[a-z0-9_]{1,60}$/.test(category) ? { category } : {}),
    ...(country && /^[A-Z]{2}$/.test(country) ? { country } : {}),
    ...(pick(one(params.plan), PLANS.map((p) => p.id)) ? { plan: one(params.plan) as Plan } : {}),
    ...(pick(one(params.sort), SORTS.map((s) => s.id)) ? { sort: one(params.sort) as ProductSort } : {}),
  };
}

/** Query string for the API (with cursor) or the page URL (without). Empty values are left out. */
export function toSearch(query: ProductQuery, options: { includeCursor?: boolean } = {}): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.country) params.set("country", query.country);
  if (query.plan) params.set("plan", query.plan);
  if (query.sort && query.sort !== DEFAULT_SORT) params.set("sort", query.sort);
  if (options.includeCursor && query.cursor) params.set("cursor", query.cursor);
  const s = params.toString();
  return s ? `?${s}` : "";
}

/** How many filters are on (category, country, plan). Search and sort don't count. */
export const activeFilterCount = (query: ProductQuery) =>
  [query.category, query.country, query.plan].filter(Boolean).length;

/**
 * A search that is really a country ("bangladesh", "BD") becomes the country
 * filter, so it finds that country's products instead of nothing. Returns
 * the code from `codes` it names, or null.
 */
export function countryFromSearch(q: string, codes: string[]): string | null {
  const term = q.trim().toLowerCase();
  if (!term) return null;
  return codes.find((code) => code.toLowerCase() === term || countryName(code).toLowerCase() === term) ?? null;
}
