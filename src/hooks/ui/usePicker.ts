"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { countries, searchCountries } from "@/lib/utils/countries";

/**
 * A panel that opens from a form field (a list of countries, a calendar): a
 * dropdown under the field from sm, a sheet over the page on a phone.
 * Closes on a tap outside it or on Esc, and focus goes back to the field's
 * button. On a phone the page behind it doesn't scroll.
 */
export function usePickerPanel() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);

    const phone = window.matchMedia("(max-width: 639px)").matches;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    if (phone) html.style.overflow = "hidden";
    // A dropdown near the bottom of the window: bring all of it into view.
    else panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });

    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      if (phone) html.style.overflow = overflow;
    };
  }, [open]);

  /** Closes the panel; focus goes back to the field's button unless it is moving on (Tab). */
  function close(returnFocus = true) {
    setOpen(false);
    if (returnFocus) button.current?.focus();
  }

  return { open, show: () => setOpen(true), close, root, button, panel };
}

/**
 * Choosing a country by typing its name (WAI-ARIA combobox with a listbox):
 * the search box filters as you type, Up and Down move through the matches,
 * Enter chooses, Esc clears the search and then closes.
 */
export function useCountryPicker(
  value: string,
  onChange: (code: string) => void,
  /** How the search box finds countries; by name unless told otherwise (calling codes, say). */
  search: (query: string) => typeof countries = searchCountries,
) {
  const picker = usePickerPanel();
  const [query, setQueryState] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const results = search(query);
  const { open } = picker;

  // Opening puts the cursor in the search box, without jumping the page.
  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true });
  }, [open]);

  // The highlighted country stays in view as Up and Down move through the list.
  useEffect(() => {
    if (open) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  /** Opens with an empty search and the current country highlighted. */
  function openList() {
    setQueryState("");
    setActive(Math.max(0, countries.findIndex((c) => c.code === value)));
    picker.show();
  }

  function setQuery(q: string) {
    setQueryState(q);
    setActive(0);
  }

  function choose(code: string) {
    onChange(code);
    picker.close();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    const last = results.length - 1;
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "PageDown" || e.key === "PageUp") {
      e.preventDefault();
      const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[e.key];
      setActive((a) => Math.min(Math.max(a + step, 0), Math.max(last, 0)));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const match = results[active];
      if (match) choose(match.code);
    } else if (e.key === "Escape" && query) {
      // The first Esc only clears the search; the panel stays open.
      e.nativeEvent.stopPropagation();
      setQuery("");
    } else if (e.key === "Tab") {
      picker.close(false);
    }
  }

  return { ...picker, openList, input, list, query, setQuery, results, active, setActive, choose, onKeyDown };
}
