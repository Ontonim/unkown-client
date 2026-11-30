"use client";

import { useDeferredValue, useState } from "react";
import type { Faq, FaqCategory } from "@/data/faqs";

/** The FAQ page's topic chips and search box, and the questions they leave on screen. */
export function useFaqFilter(items: Faq[]) {
  const [category, setCategory] = useState<FaqCategory | "All">("All");
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());

  const visible = items.filter(
    (f) =>
      (category === "All" || f.category === category) &&
      (!q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)),
  );

  return { category, setCategory, query, setQuery, visible };
}
