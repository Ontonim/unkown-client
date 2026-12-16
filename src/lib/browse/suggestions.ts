import type { ProductSummary } from "@/types/browse";
import { categoryLabel } from "./format";
import { toSearch } from "./query";

/**
 * Suggestions under the top-bar search while typing: matching products first,
 * then the companies and categories they belong to when those match too.
 * Built from one product search, so it costs a single API call. Pure.
 */

export const SUGGEST_MIN_LENGTH = 2;
export const SUGGEST_LIMIT = 8;
export const SUGGEST_DELAY_MS = 250;

export type SuggestionKind = "product" | "company" | "category";

export type Suggestion = {
  kind: SuggestionKind;
  key: string;
  label: string;
  detail: string;
  href: string;
  /** Two letters for the product or company tile. */
  initials: string;
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

export function buildSuggestions(products: ProductSummary[], term: string, maxProducts = 5): Suggestion[] {
  const needle = term.trim().toLowerCase();
  if (!needle) return [];
  const out: Suggestion[] = products.slice(0, maxProducts).map((p) => ({
    kind: "product",
    key: `p:${p.slug}`,
    label: p.name,
    detail: `${p.company.name} · ${categoryLabel(p.category)}`,
    href: `/app/products/${encodeURIComponent(p.slug)}`,
    initials: initialsOf(p.name),
  }));

  const companies = new Map<string, ProductSummary["company"]>();
  const categories = new Map<string, number>();
  for (const p of products) {
    if (p.company.name.toLowerCase().includes(needle)) companies.set(p.company.slug, p.company);
    if (categoryLabel(p.category).toLowerCase().includes(needle) || p.category.toLowerCase().includes(needle))
      categories.set(p.category, (categories.get(p.category) ?? 0) + 1);
  }
  for (const c of [...companies.values()].slice(0, 2)) {
    out.push({
      kind: "company",
      key: `c:${c.slug}`,
      label: c.name,
      detail: "Company",
      href: `/app/companies/${encodeURIComponent(c.slug)}`,
      initials: initialsOf(c.name),
    });
  }
  for (const [id] of [...categories].slice(0, 2)) {
    out.push({
      kind: "category",
      key: `k:${id}`,
      label: categoryLabel(id),
      detail: "Category",
      href: `/app/explore${toSearch({ category: id })}`,
      initials: "",
    });
  }
  return out;
}

/** Splits a label around the first match of `term`, so the match can be shown in bold. */
export function splitMatch(label: string, term: string): { before: string; match: string; after: string } {
  const needle = term.trim().toLowerCase();
  const at = needle ? label.toLowerCase().indexOf(needle) : -1;
  if (at < 0) return { before: label, match: "", after: "" };
  return { before: label.slice(0, at), match: label.slice(at, at + needle.length), after: label.slice(at + needle.length) };
}
