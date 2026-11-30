"use client";

import { useEffect } from "react";

/**
 * Adds `is-in` to every `.reveal` element as it scrolls into view, staggering
 * elements that arrive together (e.g. a row of cards). Each element animates
 * once, then is no longer observed. A MutationObserver picks up elements added
 * by client-side navigation. Does nothing unless <html> has the `motion` class.
 */
export function useRevealOnScroll() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("motion")) return;

    const seen = new WeakSet<Element>();
    const started = performance.now();

    // Streamed sections may hydrate after this component. Touching their
    // class/style before React has hydrated them causes a mismatch, so wait
    // until React owns the node (with a 3s safety net so nothing stays hidden).
    const hydrated = (el: Element) =>
      performance.now() - started > 3000 || Object.keys(el).some((k) => k.startsWith("__reactFiber$"));

    const waiting = new Set<HTMLElement>();
    let retry = 0;

    const show = (el: HTMLElement, n: number) => {
      el.style.setProperty("--stagger", `${Math.min(n, 5) * 90}ms`);
      el.classList.add("is-in");
    };

    const flush = () => {
      retry = 0;
      let n = 0;
      for (const el of waiting) {
        if (!hydrated(el)) continue;
        waiting.delete(el);
        show(el, n++);
      }
      if (waiting.size) retry = window.setTimeout(flush, 120);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          io.unobserve(entry.target);
          waiting.add(entry.target as HTMLElement);
        }
        if (!retry) flush();
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );

    const scan = () => {
      document.querySelectorAll(".reveal:not(.is-in)").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
      });
    };

    scan();

    let frame = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      clearTimeout(retry);
      cancelAnimationFrame(frame);
      mo.disconnect();
      io.disconnect();
    };
  }, []);
}
