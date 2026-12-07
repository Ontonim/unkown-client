"use client";

import type { ReactNode } from "react";
import { useDisclosure } from "@/hooks/ui/useUi";
import { Icon, Sheet } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * One part of the balance, with the colour it has in the Wallet's bar. The
 * row itself is plain text, so its note can hold a link (Invest, History);
 * the ⓘ button opens a short sheet saying what the part is, with `details`
 * (the pending transfers) under the explanation.
 */
export function BalanceRow({
  label,
  value,
  note,
  explain,
  dot,
  details,
}: {
  label: string;
  value: string;
  note: ReactNode;
  explain: string;
  dot: string;
  details?: ReactNode;
}) {
  const { open, show, hide } = useDisclosure();

  return (
    <div className="flex min-h-14 items-center gap-3 py-2 pr-2 pl-5">
      <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full ring-1 ring-navy-900/10", dot, note ? "mt-1.5 self-start" : null)} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink-900">{label}</p>
        {note && <p className="mt-0.5 text-[13px] text-ink-500 sm:text-xs">{note}</p>}
      </div>
      <span className="tabular text-sm font-semibold text-ink-900">{value}</span>
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-label={`What is ${label}?`}
        className="flex size-11 shrink-0 items-center justify-center rounded-full text-navy-500 transition-colors hover:bg-navy-50 hover:text-navy-700"
      >
        <Icon name="info" className="size-[18px]" />
      </button>
      <Sheet open={open} onClose={hide} title={label}>
        <p className="tabular text-2xl font-semibold text-ink-900">{value}</p>
        <p className="mt-2 text-[15px] text-ink-700">{explain}</p>
        {details && <div className="mt-5">{details}</div>}
      </Sheet>
    </div>
  );
}
