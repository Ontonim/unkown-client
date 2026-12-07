import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * A plain deep navy block for the one figure a screen is about (the balance,
 * the portfolio value, the amount being invested). No rings, grids or glows:
 * the colour and the number do the work. Children set their own padding.
 */
export function BrandPanel({ className, children, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("overflow-hidden bg-navy-900 text-white", className)} {...props}>
      {children}
    </div>
  );
}

/** The small label above a BrandPanel's figure, in plain words. */
export function PanelEyebrow({ id, children }: { id?: string; children: string }) {
  return (
    <p id={id} className="text-sm text-navy-200">
      {children}
    </p>
  );
}

/** Gain and loss colours that stay readable on navy. The sign and the word still carry the meaning. */
export const onDarkTone = (cents: number) => (cents > 0 ? "text-green-400" : cents < 0 ? "text-danger-300" : "text-navy-100");
