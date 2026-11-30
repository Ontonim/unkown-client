"use client";

import { useDeferredValue, useState } from "react";
import type { Faq, FaqCategory } from "@/data/faqs";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/** Accordion built on native <details>; answers stay in the DOM for search engines. */
export function FaqAccordion({ items }: { items: Faq[] }) {
  return (
    <div className="divide-y divide-ink-900/10 border-y border-ink-900/10">
      {items.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-left [&::-webkit-details-marker]:hidden">
            <span className="text-[17px] tracking-[-0.01em] text-ink-900 sm:text-lg">{item.q}</span>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-ink-900/15 text-ink-900 transition-transform duration-300 ease-luxe group-open:rotate-45">
              <Icon name="plus" className="size-4" />
            </span>
          </summary>
          <p className="-mt-1 max-w-2xl pr-12 pb-7 text-[15px] leading-relaxed text-ink-500">
            {item.a}
          </p>
        </details>
      ))}
    </div>
  );
}

export function FaqExplorer({ items, categories }: { items: Faq[]; categories: FaqCategory[] }) {
  const [category, setCategory] = useState<FaqCategory | "All">("All");
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());

  const visible = items.filter(
    (f) =>
      (category === "All" || f.category === category) &&
      (!q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)),
  );

  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Search questions</span>
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions, e.g. “escrow” or “fee”"
          className="h-13 w-full rounded-full border border-ink-900/15 bg-surface pr-4 pl-12 text-base text-ink-900 placeholder:text-ink-400 focus:border-pine-300 focus:outline-none"
        />
      </label>

      <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Filter by topic">
        {(["All", ...categories] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors",
              category === c ? "bg-pine-900 text-white" : "bg-surface text-ink-700 ring-1 ring-sand-200 hover:bg-sand-100",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        {visible.length} questions shown
      </p>

      <div className="mt-6">
        {visible.length > 0 ? (
          <FaqAccordion items={visible} />
        ) : (
          <div className="rounded-2xl border border-dashed border-sand-300 bg-surface px-6 py-14 text-center">
            <p className="font-semibold text-ink-900">No questions match “{query}”</p>
            <p className="mt-1 text-sm text-ink-500">Try another word, or contact our team below.</p>
          </div>
        )}
      </div>
    </div>
  );
}
