"use client";

import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";

/**
 * State for the design-system pieces in src/components/ui and for small
 * screen-level choices (which tab, which sheet is open). Components keep no
 * state of their own (docs/structure.md).
 */

/** Something that opens and closes: a sheet, a menu. */
export function useDisclosure(initial = false) {
  const [open, setOpen] = useState(initial);
  return { open, show: () => setOpen(true), hide: () => setOpen(false), toggle: () => setOpen((o) => !o) };
}

/** One choice out of several: a filter chip, a view. */
export function useChoice<T>(initial: T) {
  const [value, setValue] = useState<T>(initial);
  return { value, choose: setValue };
}

/** The item a sheet is showing, or null while it is closed. */
export function useSelected<T>() {
  const [selected, setSelected] = useState<T | null>(null);
  return { selected, select: (item: T) => setSelected(item), clear: () => setSelected(null) };
}

/** Keeps a native <dialog> open while `open` is true; showModal gives focus trapping and Esc. */
export function useDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return ref;
}

/** Copies a value and says "Copied" for two seconds; `failed` when the browser blocks the clipboard. */
export function useCopy(value: string, resetMs = 2000) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), resetMs);
    return () => clearTimeout(t);
  }, [copied, resetMs]);

  /** True when the value reached the clipboard. */
  async function copy(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(value);
      setFailed(false);
      setCopied(true);
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  }

  return { copied, failed, copy };
}

/** Asks the server for the screen again, without a full page reload. */
export function useRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return { pending, refresh: () => startTransition(() => router.refresh()) };
}

const COUNT_UP_MS = 1800;
const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * A money figure that never shows a wrong amount: it starts on the real value
 * and, only when the value changes (a refresh, a live update), rolls from the
 * old figure to the new one. People who prefer reduced motion see the new
 * value straight away.
 */
export function useValueChange(value: number, durationMs = 900) {
  const [display, setDisplay] = useState(value);
  const shown = useRef(value);

  useEffect(() => {
    const from = shown.current;
    if (from === value) return;
    let frame = 0;
    const show = (v: number) => {
      shown.current = v;
      setDisplay(v);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame = requestAnimationFrame(() => show(value));
    } else {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min((now - start) / durationMs, 1);
        show(t === 1 ? value : from + (value - from) * easeOutExpo(t));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  return display;
}

/**
 * A number that rolls up from zero the first time its element scrolls into
 * view. Starts at the final value, so the server and screen readers get it
 * right, and stays there for people who prefer reduced motion.
 */
export function useCountUp<E extends Element>(value: number, durationMs = COUNT_UP_MS) {
  const ref = useRef<E>(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min((now - start) / durationMs, 1);
          setDisplay(value * easeOutExpo(t));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, durationMs]);

  return { ref, display };
}

/**
 * Accessible tabs (WAI-ARIA pattern): the active tab, and Left and Right
 * arrows that move between tabs and focus the new one.
 */
export function useTabs(keys: string[], initial?: string) {
  const [active, setActive] = useState(initial ?? keys[0]);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
    if (!(e.key in step)) return;
    e.preventDefault();
    const next = (index + step[e.key] + keys.length) % keys.length;
    setActive(keys[next]);
    tabRefs.current[next]?.focus();
  };

  const tabRef = (index: number) => (el: HTMLButtonElement | null) => {
    tabRefs.current[index] = el;
  };

  return { active, select: setActive, onKeyDown, tabRef };
}

/**
 * A menu or panel that drops from a button (the account menu, the
 * notifications panel). Closes on a click outside, on Esc (focus goes back to
 * the button) and when the route changes.
 */
export function usePopover(pathname: string | null) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [lastPath, setLastPath] = useState(pathname);

  // A new screen closes the popover (adjusting state during render, not in an effect).
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (open) setOpen(false);
  }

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
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return { open, setOpen, toggle: () => setOpen((o) => !o), close: () => setOpen(false), root, button };
}

/**
 * A number that glides from its last value to a new one when it changes
 * (the balance after a deposit or an investment). The first value shows as
 * is; reduced motion jumps straight to the new value. `changed` counts the
 * changes, to key a one-off flash.
 */
export function useTween(value: number, durationMs = 900) {
  const [display, setDisplay] = useState(value);
  const [changed, setChanged] = useState(0);
  // A new value: count it during render (React's "adjust state on prop change"), animate in the effect.
  const [target, setTarget] = useState(value);
  if (target !== value) {
    setTarget(value);
    setChanged((c) => c + 1);
  }
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    from.current = value;
    const ms = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : durationMs;
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = ms === 0 ? 1 : Math.min((now - t0) / ms, 1);
      setDisplay(start + (value - start) * easeOutExpo(t));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  return { display, changed };
}

/** One short buzz when a screen opens, on phones that support it (a confirmed investment). */
export function useVibrateOnce(pattern: number | number[] = 30) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    navigator.vibrate?.(pattern);
    // Once per mount, whatever the pattern.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
