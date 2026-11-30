"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

export type JourneyStep = { title: string; body: string; detail?: string[]; time?: string };
export type Journey = { key: string; label: string; icon: IconName; steps: JourneyStep[] };

/** Journey steps as cards. With more than one journey, accessible tabs (WAI-ARIA pattern) switch between them. */
export function JourneyTabs({ journeys, initial }: { journeys: Journey[]; initial?: string }) {
  const [active, setActive] = useState(initial ?? journeys[0].key);
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = journeys.find((j) => j.key === active) ?? journeys[0];

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = (index + keys[e.key] + journeys.length) % journeys.length;
    setActive(journeys[next].key);
    tabRefs.current[next]?.focus();
  };

  const tabbed = journeys.length > 1;

  return (
    <div>
      {tabbed && (
      <div
        role="tablist"
        aria-label="Choose a journey"
        className="inline-flex rounded-full border border-ink-900/10 bg-surface p-1"
      >
        {journeys.map((j, i) => {
          const selected = j.key === active;
          return (
            <button
              key={j.key}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              type="button"
              id={`${baseId}-tab-${j.key}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(j.key)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-300 ease-luxe sm:px-5",
                selected ? "bg-pine-900 text-white shadow-[0_6px_16px_-6px_rgb(23_58_94/0.6)]" : "text-ink-500 hover:text-ink-900",
              )}
            >
              <Icon name={j.icon} className="size-4" />
              {j.label}
            </button>
          );
        })}
      </div>
      )}

      <ol
        key={current.key}
        id={`${baseId}-panel`}
        role={tabbed ? "tabpanel" : undefined}
        aria-labelledby={tabbed ? `${baseId}-tab-${current.key}` : undefined}
        className={cn("relative grid gap-4 md:grid-cols-2 xl:grid-cols-4", tabbed && "mt-10")}
      >
        {current.steps.map((step, i) => (
          <li
            key={step.title}
            className="relative flex flex-col rounded-2xl border border-ink-900/10 bg-surface p-6 animate-fade-in sm:p-7"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="flex items-center justify-between">
              <span className="label-mono text-ink-400 tabular">
                {String(i + 1).padStart(2, "0")}
              </span>
              {step.time && (
                <span className="label-mono text-lime-700">
                  {step.time}
                </span>
              )}
            </div>
            <h3 className="mt-10 text-xl font-medium tracking-[-0.015em]">{step.title}</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-500">{step.body}</p>
            {step.detail && (
              <ul className="mt-5 space-y-2 border-t border-ink-900/10 pt-5 text-sm text-ink-700">
                {step.detail.map((d) => (
                  <li key={d} className="flex gap-2.5">
                    <Icon name="check" className="mt-0.5 size-4 shrink-0 text-ink-900" strokeWidth={2} />
                    {d}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
