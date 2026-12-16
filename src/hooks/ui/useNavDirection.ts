"use client";

import { useEffect } from "react";
import { markNavBack } from "@/lib/navigation/direction";

type NavigationLike = EventTarget & { currentEntry?: { index: number } | null };
type EntryChange = Event & { navigationType?: string; from?: { index: number } };

/**
 * Screen transitions for every way of moving around (see globals.css, "page"):
 *
 * - Links play React's view transition from app/(app)/app/template.tsx. Any tap
 *   clears `data-nav`, so a link pushes the new screen in from the right; the
 *   in-app Back link marks it "back" first, so it slides in from the left.
 * - The browser's back and forward buttons (and Back, which calls
 *   router.back()) don't: React applies a popstate update at once, to keep the
 *   scroll position, so it never starts a view transition. Here the popstate is
 *   held, a view transition is started by hand, and the same event is handed to
 *   the router inside it. `data-nav` says which way it went, `data-nav-pop`
 *   that the whole screen (the root snapshot) is what moves.
 *
 * It steps aside when the browser already animates the step itself (a swipe
 * back on iOS), when the user prefers reduced motion, and where view
 * transitions don't exist.
 */
export function useNavDirection() {
  useEffect(() => {
    const root = document.documentElement;
    const nav = (window as unknown as { navigation?: NavigationLike }).navigation;
    let direction: "back" | "forward" = "back";
    let replaying = false;

    const onTap = () => delete root.dataset.nav;
    const onEntryChange = (e: Event) => {
      const { navigationType, from } = e as EntryChange;
      const now = nav?.currentEntry?.index;
      if (navigationType === "traverse" && from && now !== undefined) direction = now > from.index ? "forward" : "back";
    };
    const onPopState = (e: PopStateEvent) => {
      if (replaying) return;
      const step = direction;
      direction = "back";
      if (step === "back") markNavBack();
      else delete root.dataset.nav;
      const animate =
        typeof document.startViewTransition === "function" &&
        !(e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!animate) return;
      // Hold the router until the old screen is captured, then let it render the new one.
      e.stopImmediatePropagation();
      const state: unknown = e.state;
      root.dataset.navPop = step;
      const transition = document.startViewTransition(() => {
        replaying = true;
        try {
          window.dispatchEvent(new PopStateEvent("popstate", { state }));
        } finally {
          replaying = false;
        }
      });
      transition.finished.finally(() => delete root.dataset.navPop);
    };

    // Capture on window runs before the router's own popstate listener.
    window.addEventListener("popstate", onPopState, true);
    window.addEventListener("click", onTap, true);
    nav?.addEventListener("currententrychange", onEntryChange);
    return () => {
      window.removeEventListener("popstate", onPopState, true);
      window.removeEventListener("click", onTap, true);
      nav?.removeEventListener("currententrychange", onEntryChange);
      onTap();
    };
  }, []);
}
