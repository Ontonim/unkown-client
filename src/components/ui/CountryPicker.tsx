"use client";

import { useId, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { useCountryPicker } from "@/hooks/ui/usePicker";
import { findCountry } from "@/lib/utils/countries";
import { cn } from "@/lib/utils/cn";
import { CountryFlag } from "./CountryFlag";
import { inputClass } from "./FormFields";
import { Icon } from "./Icon";

/**
 * Choosing a country, with a search box and each country's flag. Sends ISO
 * 3166-1 alpha-2 codes, as the API expects. A dropdown under the field from
 * sm; on a phone it covers the screen, search box on top, so the keyboard
 * never hides it.
 */
export function CountryPicker({
  id,
  value,
  onChange,
  title = "Choose a country",
  placeholder = "Choose a country",
  invalid,
  describedBy,
}: {
  /** The button's id, so a <label htmlFor> names it. */
  id: string;
  value: string;
  onChange: (code: string) => void;
  /** The heading on a phone, where the list covers the screen ("Your nationality"). */
  title?: string;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const { open, root, button, openList, close, ...panel } = useCountryPicker(value, onChange);
  const selected = findCountry(value);

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        id={id}
        onClick={open ? () => close() : openList}
        aria-haspopup="listbox"
        aria-expanded={open}
        // A button can't be aria-invalid; its error is read out through describedBy.
        data-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(
          inputClass,
          "flex items-center gap-3 pr-11 text-left",
          "data-invalid:border-danger-700 data-invalid:hover:border-danger-700",
          open && "border-navy-900 shadow-[0_0_0_4px_rgb(16_163_127/0.35)]",
        )}
      >
        {selected ? (
          <>
            <CountryFlag code={selected.code} />
            <span className="truncate">{selected.name}</span>
          </>
        ) : (
          <span className="truncate text-ink-400">{placeholder}</span>
        )}
        <Icon
          name="chevronDown"
          className={cn("pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink-500 transition-transform duration-200", open && "rotate-180")}
        />
      </button>

      {open && <CountryPanel {...panel} close={close} value={value} title={title} />}
    </div>
  );
}

/**
 * The open list of a country picker: a search box and the matching
 * countries, each with its flag. Shared by CountryPicker and PhoneInput.
 */
export function CountryPanel({
  panel,
  input,
  list,
  query,
  results,
  active,
  setQuery,
  setActive,
  choose,
  close,
  onKeyDown,
  value,
  title,
  searchPlaceholder = "Search countries",
  searchLabel = "Search for a country",
  trailing,
}: {
  panel: RefObject<HTMLDivElement | null>;
  input: RefObject<HTMLInputElement | null>;
  list: RefObject<HTMLUListElement | null>;
  query: string;
  results: { code: string; name: string }[];
  active: number;
  setQuery: (q: string) => void;
  setActive: (i: number) => void;
  choose: (code: string) => void;
  close: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  value: string;
  title: string;
  searchPlaceholder?: string;
  searchLabel?: string;
  /** Shown at the end of each row, before the tick (a calling code, say). */
  trailing?: (code: string) => ReactNode;
}) {
  const listId = useId();
  const optionId = (code: string) => `${listId}-${code}`;

  return (
    <div
      ref={panel}
      className={cn(
        // A phone: the whole screen, so the keyboard can't cover the search box.
        "fixed inset-0 z-[60] flex flex-col bg-white animate-sheet-up",
        // From sm: a dropdown under the field.
        "sm:absolute sm:inset-x-0 sm:top-full sm:bottom-auto sm:z-50 sm:mt-2 sm:max-h-[23rem] sm:rounded-2xl sm:border sm:border-sand-200 sm:shadow-lift sm:animate-drop-in",
      )}
    >
      <div className="flex items-center justify-between gap-4 px-4 pt-[calc(0.5rem+env(safe-area-inset-top))] sm:hidden">
        <p className="text-lg font-semibold text-ink-900">{title}</p>
        <button
          type="button"
          onClick={() => close()}
          aria-label="Close"
          className="-mr-2 flex size-11 items-center justify-center rounded-full text-ink-700 hover:bg-sand-50"
        >
          <Icon name="x" className="size-5" />
        </button>
      </div>

      <div className="border-b border-sand-200 p-3 sm:p-2">
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-500" />
          <input
            ref={input}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results[active] ? optionId(results[active].code) : undefined}
            aria-label={searchLabel}
            placeholder={searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="done"
            className="h-12 w-full rounded-xl bg-sand-50 pr-3 pl-10 text-base text-ink-900 placeholder:text-ink-400 focus:bg-white focus:shadow-[0_0_0_2px_var(--color-navy-900)] focus:outline-none sm:h-11"
          />
        </div>
      </div>

      <ul
        ref={list}
        id={listId}
        role="listbox"
        aria-label="Countries"
        className="flex-1 overflow-y-auto overscroll-contain p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:p-1.5"
      >
        {results.map((c, i) => {
          const isSelected = c.code === value;
          return (
            <li
              key={c.code}
              id={optionId(c.code)}
              role="option"
              aria-selected={isSelected}
              data-index={i}
              onClick={() => choose(c.code)}
              onMouseMove={() => i !== active && setActive(i)}
              className={cn(
                "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 text-[15px] text-ink-900 sm:min-h-11",
                i === active && "bg-sand-100",
                isSelected && "font-semibold",
              )}
            >
              <CountryFlag code={c.code} />
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
              {trailing?.(c.code)}
              {isSelected && <Icon name="check" className="size-4 shrink-0 text-navy-700" strokeWidth={2.4} />}
            </li>
          );
        })}
        {results.length === 0 && (
          <li className="px-4 py-10 text-center text-sm text-ink-500">
            No country matches &ldquo;{query.trim()}&rdquo;. Try its English name.
          </li>
        )}
      </ul>
      <p role="status" className="sr-only">
        {query ? (results.length === 1 ? "1 country" : `${results.length} countries`) : ""}
      </p>
    </div>
  );
}
