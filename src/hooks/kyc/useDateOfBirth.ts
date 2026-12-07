"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { usePickerPanel } from "@/hooks/ui/usePicker";
import {
  birthYears,
  daysIn,
  isTooRecent,
  latestBirthday,
  padPart,
  parseDateText,
  readDate,
  toIsoDate,
  typeInto,
  type DatePart,
  type DateParts,
} from "@/lib/kyc/dob";

const ORDER: DatePart[] = ["day", "month", "year"];
const SEPARATORS = ["/", "-", ".", " ", ","];

type View = { step: "year" } | { step: "month"; year: number } | { step: "day"; year: number; month: number };

/**
 * The date of birth field (see src/lib/kyc/dob.ts). The boxes: typing moves
 * on by itself, "/" skips ahead, Backspace in an empty box goes back, and a
 * pasted date fills all three. The calendar: year, then month, then day.
 */
export function useDateOfBirth(value: DateParts, onChange: (next: DateParts) => void) {
  const [today] = useState(() => new Date());
  const boxes = useRef<Partial<Record<DatePart, HTMLInputElement | null>>>({});
  const calendar = usePickerPanel();
  const [view, setView] = useState<View>({ step: "year" });

  const focusBox = (part: DatePart | undefined) => {
    const box = part && boxes.current[part];
    if (!box) return;
    box.focus();
    box.select();
  };
  const neighbour = (part: DatePart, step: 1 | -1) => ORDER[ORDER.indexOf(part) + step];

  function onBoxChange(part: DatePart, raw: string) {
    const { value: typed, done } = typeInto(part, raw);
    onChange({ ...value, [part]: typed });
    if (done) focusBox(neighbour(part, 1));
  }

  function onBoxKeyDown(part: DatePart, e: KeyboardEvent<HTMLInputElement>) {
    const box = e.currentTarget;
    const atStart = box.selectionStart === 0 && box.selectionEnd === 0;
    const atEnd = box.selectionStart === box.value.length;
    if (e.key === "Backspace" && !box.value && part !== "day") {
      e.preventDefault();
      focusBox(neighbour(part, -1));
    } else if (e.key === "ArrowLeft" && atStart && part !== "day") {
      e.preventDefault();
      focusBox(neighbour(part, -1));
    } else if (e.key === "ArrowRight" && atEnd && part !== "year") {
      e.preventDefault();
      focusBox(neighbour(part, 1));
    } else if (SEPARATORS.includes(e.key)) {
      // "21/4/1990" typed in one go: the "/" closes the box and moves on.
      e.preventDefault();
      if (!box.value || part === "year") return;
      onChange({ ...value, [part]: padPart(part, box.value) });
      focusBox(neighbour(part, 1));
    }
  }

  function onBoxPaste(e: ClipboardEvent<HTMLInputElement>) {
    const parsed = parseDateText(e.clipboardData.getData("text"));
    if (!parsed) return;
    e.preventDefault();
    onChange(parsed);
    boxes.current.year?.focus();
  }

  /** A click on the field's empty space puts the cursor in the first box still empty. */
  function focusFirstEmpty() {
    focusBox(ORDER.find((p) => !value[p]) ?? "year");
  }

  const boxRef = (part: DatePart) => (el: HTMLInputElement | null) => {
    boxes.current[part] = el;
  };

  /* ------------------------------------------------------------ calendar */

  /** Opens on the date already there, or the year of it, or the list of years. */
  function openCalendar() {
    const iso = toIsoDate(value);
    const year = Number(value.year);
    const years = birthYears(today);
    if (iso && years.includes(year)) setView({ step: "day", year, month: Number(value.month) });
    else if (years.includes(year)) setView({ step: "month", year });
    else setView({ step: "year" });
    calendar.show();
  }

  // Each step puts focus on its chosen or first cell, so the keyboard carries on from there.
  const { open, panel } = calendar;
  useEffect(() => {
    if (!open) return;
    const cell =
      panel.current?.querySelector<HTMLButtonElement>('[data-cell][aria-pressed="true"]') ??
      panel.current?.querySelector<HTMLButtonElement>("[data-cell]:not(:disabled)");
    if (!cell) return;
    cell.focus({ preventScroll: true });
    // Scrolls the list of years only, never the page behind the calendar.
    const list = cell.closest<HTMLElement>("[data-scroll]");
    if (list) list.scrollTop = cell.offsetTop - list.clientHeight / 2 + cell.offsetHeight / 2;
  }, [open, view, panel]);

  function pickYear(year: number) {
    onChange({ ...value, year: String(year) });
    setView({ step: "month", year });
  }

  function pickMonth(year: number, month: number) {
    onChange({ ...value, year: String(year), month: String(month).padStart(2, "0") });
    setView({ step: "day", year, month });
  }

  function pickDay(year: number, month: number, day: number) {
    onChange({ year: String(year), month: String(month).padStart(2, "0"), day: String(day).padStart(2, "0") });
    calendar.close();
  }

  /** The month before or after, in the day step. */
  function moveMonth(step: 1 | -1) {
    if (view.step !== "day") return;
    const index = view.year * 12 + view.month - 1 + step;
    setView({ step: "day", year: Math.floor(index / 12), month: (index % 12) + 1 });
  }

  const latest = latestBirthday(today);
  const oldest = birthYears(today).at(-1)!;
  const canGoBack = view.step === "day" && !(view.year === oldest && view.month === 1);
  const canGoOn = view.step === "day" && (view.year < latest.year || view.month < latest.month);

  /** Arrow keys move between the calendar's cells, `columns` to a row. */
  function onGridKeyDown(e: KeyboardEvent<HTMLElement>, columns: number) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[e.key];
    if (!step) return;
    const cells = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-cell]")];
    const from = cells.indexOf(document.activeElement as HTMLButtonElement);
    let to = from + step;
    while (cells[to]?.disabled) to += Math.sign(step);
    if (from < 0 || !cells[to]) return;
    e.preventDefault();
    cells[to].focus();
  }

  return {
    reading: readDate(value, today),
    boxRef,
    onBoxChange,
    onBoxKeyDown,
    onBoxPaste,
    focusFirstEmpty,
    // The calendar panel: its elements, and whether it is open.
    root: calendar.root,
    calendarButton: calendar.button,
    panel: calendar.panel,
    calendarOpen: open,
    openCalendar,
    closeCalendar: () => calendar.close(),
    /** The calendar's steps (no refs, so its parts can be passed to the pieces that draw them). */
    calendar: {
      close: () => calendar.close(),
      view,
      showYears: () => setView({ step: "year" }),
      showMonths: (year: number) => setView({ step: "month", year }),
      years: birthYears(today),
      pickYear,
      pickMonth,
      pickDay,
      moveMonth,
      canGoBack,
      canGoOn,
      onGridKeyDown,
      /** Too recent for someone old enough to invest: shown, but can't be chosen. */
      isTooRecent: (year: number, month: number, day?: number) => isTooRecent(today, year, month, day),
      daysIn,
    },
  };
}
