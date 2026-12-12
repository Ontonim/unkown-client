"use client";

import { useId } from "react";
import { useTopBarSearch } from "@/hooks/browse/useTopBarSearch";
import { useDialog } from "@/hooks/ui/useUi";
import { SEARCH_MAX_LENGTH } from "@/lib/browse/recent-searches";
import { splitMatch, type Suggestion } from "@/lib/browse/suggestions";
import { Icon, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * Search from any app screen. The top bar holds a search button (an icon on
 * phones and desktop, a labelled pill on tablets); it opens one quiet search
 * field over a blurred page. While you type it suggests matching products,
 * companies and categories (arrow keys move through them); with nothing typed
 * it shows the last few searches as chips. Enter goes to Explore (`/app/explore?q=…`). Built on <dialog>, so focus
 * stays inside, Esc closes it and focus returns to the button.
 */
export function TopBarSearch() {
  const { open, openSearch, close, query, setQuery, recent, suggestions, loading, searched, active, setActive, onKeyDown, submit, search, choose, clearRecent } =
    useTopBarSearch();
  const ref = useDialog(open);
  const inputId = useId();
  const listId = useId();
  const optionId = (i: number) => `${listId}-${i}`;

  return (
    <>
      <button
        type="button"
        onClick={openSearch}
        aria-label="Search"
        aria-haspopup="dialog"
        className={cn(
          "group inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-full bg-navy-50 text-sm text-ink-500",
          "transition-[background-color,color,transform] duration-200 ease-luxe hover:bg-navy-100 hover:text-navy-900 active:scale-95",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-900/40",
          // Tablets have room for a labelled pill; phones and the busy desktop bar keep the icon.
          "sm:w-44 sm:justify-start sm:px-3.5 lg:w-11 lg:justify-center lg:px-0",
        )}
      >
        <Icon name="search" className="size-[18px] text-navy-700 transition-transform duration-200 ease-luxe group-hover:scale-110" />
        <span className="hidden sm:inline lg:hidden">Search</span>
        <kbd className="ml-auto hidden rounded-md border border-sand-200 bg-white px-1.5 font-sans text-[11px] font-medium text-ink-400 sm:inline lg:hidden">
          /
        </kbd>
      </button>

      <dialog
        ref={ref}
        onClose={close}
        onClick={(e) => {
          // A tap on the blurred page around the field closes it.
          if (e.target === ref.current) close();
        }}
        aria-label="Search"
        className={cn(
          "fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0",
          "backdrop:animate-dim-in backdrop:bg-navy-950/30 backdrop:backdrop-blur-[3px]",
        )}
      >
        {/* The space around the panel is the dialog itself, so a tap there counts as outside. */}
        <div className="pointer-events-none flex justify-center px-3 pt-3 sm:pt-[14vh]">
          {open && (
            <div
              className={cn(
                "animate-search-in pointer-events-auto w-full max-w-md overflow-hidden rounded-2xl",
                "border border-white/60 bg-white/80 backdrop-blur-2xl backdrop-saturate-150",
                "shadow-[0_24px_60px_-20px_rgb(11_31_58/0.4),inset_0_1px_0_rgb(255_255_255/0.8)]",
              )}
            >
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
                className="flex h-14 items-center gap-3 px-4"
              >
                <Icon name="search" className="size-5 shrink-0 text-ink-400" />
                <label htmlFor={inputId} className="sr-only">
                  Search products or companies
                </label>
                <input
                  id={inputId}
                  name="q"
                  type="search"
                  enterKeyHint="search"
                  maxLength={SEARCH_MAX_LENGTH}
                  autoComplete="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onKeyDown}
                  role="combobox"
                  aria-expanded={searched !== ""}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={active >= 0 ? optionId(active) : undefined}
                  placeholder="Search products or companies"
                  className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink-900 outline-none placeholder:text-ink-400 [&::-webkit-search-cancel-button]:hidden"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear"
                    className="animate-pop -mr-1.5 flex size-8 shrink-0 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-ink-900/5 hover:text-ink-700"
                  >
                    <Icon name="x" className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={close}
                    className="-mr-1 shrink-0 rounded-md border border-ink-900/10 px-1.5 py-0.5 text-[11px] font-medium text-ink-400 transition-colors hover:text-ink-700"
                  >
                    Esc
                  </button>
                )}
              </form>

              {searched ? (
                <div className="border-t border-ink-900/5 p-1.5">
                  <ul id={listId} role="listbox" aria-label="Suggestions" aria-busy={loading}>
                    {loading && suggestions.length === 0
                      ? [0, 1, 2].map((i) => (
                          <li key={i} aria-hidden="true" className="flex items-center gap-3 px-2.5 py-2">
                            <span className="size-9 shrink-0 animate-pulse rounded-xl bg-ink-900/[0.06]" />
                            <span className="flex-1 space-y-1.5">
                              <span className="block h-3 w-2/5 animate-pulse rounded bg-ink-900/[0.06]" />
                              <span className="block h-2.5 w-3/5 animate-pulse rounded bg-ink-900/[0.04]" />
                            </span>
                          </li>
                        ))
                      : suggestions.map((s, i) => (
                          <SuggestionRow
                            key={s.key}
                            id={optionId(i)}
                            suggestion={s}
                            term={searched}
                            index={i}
                            active={i === active}
                            onHover={() => setActive(i)}
                            onChoose={() => choose(s)}
                          />
                        ))}
                  </ul>
                  {!loading && suggestions.length === 0 && (
                    <p className="animate-fade-in px-3 pt-2 pb-1 text-[13px] text-ink-500">No quick matches. Press Enter to search everything.</p>
                  )}
                  <button
                    type="button"
                    onClick={() => search(query)}
                    className="mt-1 flex h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-[13px] text-ink-500 transition-colors hover:bg-ink-900/[0.04] hover:text-ink-900"
                  >
                    <Icon name="search" className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">
                      See all results for <span className="font-semibold text-ink-900">“{searched}”</span>
                    </span>
                    <kbd className="hidden rounded border border-ink-900/10 px-1 font-sans text-[10px] text-ink-400 sm:inline">Enter</kbd>
                  </button>
                </div>
              ) : recent.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-ink-900/5 px-4 py-3">
                  {recent.map((term, i) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => search(term)}
                      style={{ animationDelay: `${80 + i * 30}ms` }}
                      className="animate-drop-in inline-flex h-8 max-w-full items-center gap-1.5 rounded-full bg-ink-900/[0.04] px-3 text-[13px] text-ink-700 transition-colors hover:bg-navy-900 hover:text-white"
                    >
                      <Icon name="clock" className="size-3.5 shrink-0 opacity-60" />
                      <span className="truncate">{term}</span>
                    </button>
                  ))}
                  <button type="button" onClick={clearRecent} className="ml-auto h-8 px-1 text-xs text-ink-400 transition-colors hover:text-ink-700">
                    Clear
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}

const kindIcon: Record<Suggestion["kind"], IconName> = { product: "layers", company: "building", category: "compass" };

/** One suggestion: a tile, the name with the typed part in bold, and what it is. */
function SuggestionRow({
  id,
  suggestion: s,
  term,
  index,
  active,
  onHover,
  onChoose,
}: {
  id: string;
  suggestion: Suggestion;
  term: string;
  index: number;
  active: boolean;
  onHover: () => void;
  onChoose: () => void;
}) {
  const { before, match, after } = splitMatch(s.label, term);
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      onMouseEnter={onHover}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onChoose}
      style={{ animationDelay: `${index * 25}ms` }}
      className={cn(
        "animate-drop-in flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition-colors",
        active ? "bg-navy-50" : "hover:bg-ink-900/[0.03]",
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-semibold",
          s.kind === "product" ? "bg-navy-900 text-green-400" : s.kind === "company" ? "bg-green-100 text-green-800" : "bg-sand-100 text-ink-700",
        )}
      >
        {s.initials || <Icon name={kindIcon[s.kind]} className="size-4" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm text-ink-700">
          {before}
          <span className="font-semibold text-ink-900">{match}</span>
          {after}
        </span>
        <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-400">
          <Icon name={kindIcon[s.kind]} className="size-3 shrink-0" />
          {s.detail}
        </span>
      </span>
      <Icon
        name="arrowRight"
        className={cn("size-4 shrink-0 text-navy-700 transition-[opacity,translate] duration-200 ease-luxe", active ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0")}
      />
    </li>
  );
}
