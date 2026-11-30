"use client";

import { useRevealOnScroll } from "@/hooks/layout/useRevealOnScroll";

/**
 * Adds `is-in` to every `.reveal` element as it scrolls into view, staggering
 * elements that arrive together (e.g. a row of cards). Each element animates
 * once, then is no longer observed. A MutationObserver picks up elements added
 * by client-side navigation, so no pathname hook is needed.
 */
export function RevealObserver() {
  useRevealOnScroll();

  return null;
}
