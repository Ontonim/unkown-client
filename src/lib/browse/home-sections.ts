import type { ProductSummary } from "@/types/browse";

/**
 * Which products each Home section shows, so one small catalogue isn't
 * repeated down the screen. Sections are read top to bottom: a product shown
 * once is left out of the card rows below it, and a section that would add
 * fewer than two products nobody has seen yet is hidden. The very first
 * section shown may hold a single product (a catalogue of one still shows).
 */

export type HomeLists = {
  closing: ProductSummary[];
  funded: ProductSummary[];
  estimate: ProductSummary[];
  newest: ProductSummary[];
};

export type HomeSections = {
  closing: ProductSummary[] | null;
  funded: ProductSummary[] | null;
  estimate: ProductSummary[] | null;
  newest: ProductSummary[] | null;
};

const MIN_NEW = 2;
const CARDS = 6;
const ROWS = 5;

/**
 * "Highest estimates", ranked by the middle of the estimate rather than its
 * best case, and without products whose estimate could be a loss: a list
 * called "highest" must not lead with something that may lose money.
 */
export function rankByEstimate(products: ProductSummary[]): ProductSummary[] {
  const mid = (p: ProductSummary) => (p.estimate ? (p.estimate.minPercent + p.estimate.maxPercent) / 2 : 0);
  return products
    .filter((p) => p.estimate !== null && p.estimate.minPercent >= 0)
    .sort((a, b) => mid(b) - mid(a) || b.estimate!.minPercent - a.estimate!.minPercent);
}

export function pickHomeSections(lists: HomeLists, alreadyShown: string[]): HomeSections {
  const shown = new Set(alreadyShown);
  const fresh = (ps: ProductSummary[]) => ps.filter((p) => !shown.has(p.slug));
  const enough = (n: number) => n >= (shown.size === 0 ? 1 : MIN_NEW);
  const show = (ps: ProductSummary[]) => {
    ps.forEach((p) => shown.add(p.slug));
    return ps;
  };

  // Card rows show only what is new. Ranked lists keep their full order, so a
  // rank always means what it says, and appear only when they add enough.
  const cards = (ps: ProductSummary[]) => {
    const next = fresh(ps).slice(0, CARDS);
    return enough(next.length) ? show(next) : null;
  };
  const ranked = (ps: ProductSummary[]) => {
    const top = ps.slice(0, ROWS);
    return enough(fresh(top).length) ? show(top) : null;
  };

  const closing = cards(lists.closing);
  const funded = ranked(lists.funded);
  const estimate = ranked(rankByEstimate(lists.estimate));
  const newest = cards(lists.newest);
  return { closing, funded, estimate, newest };
}
