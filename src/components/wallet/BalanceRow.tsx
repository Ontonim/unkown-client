"use client";

import type { ReactNode } from "react";
import { useDisclosure } from "@/hooks/ui/useUi";
import { Icon, Sheet } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { glassTile } from "@/components/app-shell/BrandPanel";

/**
 * One part of the balance as a tile, with the colour it has in the Wallet's bar. The
 * tile itself is plain text, so its note can hold a link (Invest, History);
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
    <div className={cn("flex h-full flex-col p-3.5 pr-1.5", glassTile)}>
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", dot)} />
        <p className="min-w-0 flex-1 text-[13px] leading-tight text-navy-200">{label}</p>
        <button
          type="button"
          onClick={show}
          aria-haspopup="dialog"
          aria-label={`What is ${label}?`}
          className="-my-2 flex size-11 shrink-0 items-center justify-center rounded-full text-navy-200 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Icon name="info" className="size-[18px]" />
        </button>
      </div>
      <p className="tabular mt-1.5 text-lg font-semibold tracking-[-0.01em] text-white">{value}</p>
      {note && <p className="mt-0.5 pr-2 text-[13px] leading-snug text-navy-200 sm:text-xs">{note}</p>}
      <Sheet open={open} onClose={hide} title={label}>
        <p className="tabular text-2xl font-semibold text-ink-900">{value}</p>
        <p className="mt-2 text-[15px] text-ink-700">{explain}</p>
        {details && <div className="mt-5">{details}</div>}
      </Sheet>
    </div>
  );
}
