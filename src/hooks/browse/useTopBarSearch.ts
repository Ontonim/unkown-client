"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { searchSuggestions } from "@/actions/browse/browse";
import { addRecentSearch, cleanSearch, exploreHref, readRecentSearches, writeRecentSearches } from "@/lib/browse/recent-searches";
import { buildSuggestions, SUGGEST_DELAY_MS, SUGGEST_MIN_LENGTH, type Suggestion } from "@/lib/browse/suggestions";

/** True when a key press is going into a field, where "/" is just a character. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/** Suggestions for one typed term; `term` says which, so a late answer for older text is ignored. */
type Found = { term: string; items: Suggestion[] };

/**
 * The top-bar search: opens a dialog (also on "/" or Ctrl/⌘+K), suggests
 * products, companies and categories while you type, remembers the last few
 * searches on this device, and sends a search to Explore. Navigations are
 * tagged "search" so the new screen plays its own entrance (see
 * app/(app)/app/template.tsx).
 */
export function useTopBarSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQueryState] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [found, setFound] = useState<Found | null>(null);
  const [active, setActive] = useState(-1);
  const latest = useRef("");

  const term = cleanSearch(query);
  const wanted = term.length >= SUGGEST_MIN_LENGTH ? term : "";
  // Only what was found for the text in the box now; anything older is dropped.
  const suggestions = found && found.term === wanted ? found.items : [];
  const loading = wanted !== "" && found?.term !== wanted;

  function reset() {
    setQueryState("");
    setFound(null);
    setActive(-1);
    setRecent(readRecentSearches());
    setOpen(true);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const shortcut = (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !isTyping(e.target));
      if (!shortcut) return;
      e.preventDefault();
      reset();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Asks for suggestions a moment after typing stops.
  useEffect(() => {
    latest.current = wanted;
    if (!wanted) return;
    const t = setTimeout(async () => {
      const res = await searchSuggestions(wanted).catch(() => null);
      if (latest.current !== wanted) return;
      setFound({ term: wanted, items: res?.ok ? buildSuggestions(res.data, wanted) : [] });
    }, SUGGEST_DELAY_MS);
    return () => clearTimeout(t);
  }, [wanted]);

  function setQuery(value: string) {
    setQueryState(value);
    setActive(-1);
  }

  function remember(text: string) {
    const clean = cleanSearch(text);
    if (clean) writeRecentSearches(addRecentSearch(readRecentSearches(), clean));
  }

  function search(text: string) {
    remember(text);
    setOpen(false);
    router.push(exploreHref(text), { transitionTypes: ["search"] });
  }

  function choose(s: Suggestion) {
    remember(query);
    setOpen(false);
    router.push(s.href, { transitionTypes: ["search"] });
  }

  /** Up and down move through the suggestions; Enter on one opens it, otherwise Enter searches. */
  function onKeyDown(e: React.KeyboardEvent) {
    if (!suggestions.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      const n = suggestions.length;
      // -1 is the text box itself: past the last suggestion you come back to it, and up from it goes to the last.
      setActive((i) => {
        const next = i + step;
        return next >= n ? -1 : next < -1 ? n - 1 : next;
      });
    }
  }

  function submit() {
    const picked = suggestions[active];
    if (picked) choose(picked);
    else search(query);
  }

  function clearRecent() {
    writeRecentSearches([]);
    setRecent([]);
  }

  return {
    open,
    openSearch: reset,
    close: () => setOpen(false),
    query,
    setQuery,
    recent,
    suggestions,
    loading,
    searched: wanted,
    active,
    setActive,
    onKeyDown,
    submit,
    search,
    choose,
    clearRecent,
  };
}
