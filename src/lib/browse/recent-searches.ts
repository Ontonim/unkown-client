/**
 * The last few searches typed into the top-bar search, kept on this device
 * only (localStorage), so the search dialog can offer them again.
 */

export const RECENT_SEARCHES_KEY = "unisonex.recent-searches";
export const RECENT_SEARCHES_MAX = 5;
export const SEARCH_MAX_LENGTH = 100;

/** Tidies a typed search: trimmed, inner runs of spaces collapsed, capped at 100 characters. */
export function cleanSearch(term: string): string {
  return term.trim().replace(/\s+/g, " ").slice(0, SEARCH_MAX_LENGTH);
}

/** Puts `term` first, drops an earlier copy of it (any case) and keeps at most `max`. Pure. */
export function addRecentSearch(list: string[], term: string, max = RECENT_SEARCHES_MAX): string[] {
  const clean = cleanSearch(term);
  if (!clean) return list.slice(0, max);
  const key = clean.toLowerCase();
  return [clean, ...list.filter((t) => t.toLowerCase() !== key)].slice(0, max);
}

/** The Explore address for a search: `/app/explore?q=…`, or Explore itself when empty. */
export function exploreHref(term: string): string {
  const clean = cleanSearch(term);
  return clean ? `/app/explore?q=${encodeURIComponent(clean)}` : "/app/explore";
}

/** Reads the saved list; anything missing, blocked or malformed reads as empty. */
export function readRecentSearches(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter((t): t is string => typeof t === "string" && t.length > 0).slice(0, RECENT_SEARCHES_MAX)
      : [];
  } catch {
    return [];
  }
}

export function writeRecentSearches(list: string[]): void {
  try {
    if (list.length) localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
    else localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Storage blocked (private mode, settings): searching still works, it just isn't remembered.
  }
}
