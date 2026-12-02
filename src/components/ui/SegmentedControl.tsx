"use client";

import { cn } from "@/lib/utils/cn";

/** A small row of choices where exactly one is on, e.g. chart ranges 1D · 7D · 1M. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: Array<{ id: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex rounded-full bg-pine-50 p-1", className)}>
      {options.map((o, i) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            // One tab stop for the group; arrows move between choices (WAI-ARIA radio group).
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.id)}
            onKeyDown={(e) => {
              const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
              if (!step) return;
              e.preventDefault();
              const next = (i + step + options.length) % options.length;
              onChange(options[next].id);
              (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
            }}
            className={cn(
              "min-h-11 min-w-11 rounded-full px-3 text-[13px] font-semibold transition-colors",
              on ? "bg-pine-900 text-white shadow-sm" : "text-ink-500 hover:text-pine-900",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
