"use client";

import { useState } from "react";

/** Which of a product's images the gallery shows; the cover (0) first. */
export function useGallery(count: number) {
  const [index, setIndex] = useState(0);
  const current = count === 0 ? 0 : Math.min(index, count - 1);
  return {
    index: current,
    show: (i: number) => setIndex(Math.max(0, Math.min(i, count - 1))),
    next: () => setIndex((current + 1) % Math.max(1, count)),
    previous: () => setIndex((current - 1 + Math.max(1, count)) % Math.max(1, count)),
  };
}
