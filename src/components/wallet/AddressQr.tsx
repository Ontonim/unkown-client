"use client";

import { useMemo } from "react";
import { qrSvgPath } from "@/lib/wallet/qr";
import { cn } from "@/lib/utils/cn";

/**
 * The deposit address as a QR code, for paying from a second device. Always
 * dark on white: some scanners can't read a light code on a dark background.
 * The memo isn't in it: wallets read memos differently, so it is copied by hand.
 */
export function AddressQr({ value, label, className }: { value: string; label: string; className?: string }) {
  const { size, path } = useMemo(() => qrSvgPath(value), [value]);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className={cn("size-44 rounded-xl bg-white text-ink-900", className)}
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}
