"use client";

import { cn } from "@/lib/utils/cn";

/**
 * An on/off switch with a label and a line of help. The button stays 44 px
 * tall to tap; the track is drawn smaller inside it.
 */
export function Switch({
  id,
  label,
  help,
  on,
  busy = false,
  onChange,
}: {
  id: string;
  label: string;
  help?: string;
  on: boolean;
  busy?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex min-h-14 items-start gap-4">
      <span className="min-w-0 flex-1">
        <span id={`${id}-label`} className="block text-[15px] font-medium text-ink-900">
          {label}
        </span>
        {help && (
          <span id={`${id}-help`} className="mt-0.5 block text-xs text-ink-500">
            {help}
          </span>
        )}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={`${id}-label`}
        aria-describedby={help ? `${id}-help` : undefined}
        aria-busy={busy}
        onClick={() => onChange(!on)}
        disabled={busy}
        className="-mt-1.5 inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full disabled:cursor-wait"
      >
        <span aria-hidden="true" className={cn("inline-flex h-8 w-13 items-center rounded-full p-1 transition-colors", on ? "bg-navy-900" : "bg-ink-900/20")}>
          <span className={cn("size-6 rounded-full bg-white shadow-sm transition-transform", on ? "translate-x-5" : "translate-x-0")} />
        </span>
      </button>
    </div>
  );
}
