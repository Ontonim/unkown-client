import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * The deep navy glass panel for the one figure a screen is about (the balance,
 * the portfolio value, the amount being invested). It sits on `navy-950` with
 * three soft brand-coloured lights behind it, so the glass on it (`glassTile`)
 * has something to show through. The lights are kept faint enough that every
 * text colour used on the panel passes 4.5:1 at their brightest point
 * (DESIGN.md, "Glass panel"). Children set their own padding.
 */
export function BrandPanel({ className, children, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("relative isolate overflow-hidden bg-navy-950 text-white", className)} {...props}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-1/4 -right-1/4 aspect-square w-3/4 rounded-full bg-green-500/18 blur-3xl" />
        <div className="absolute top-1/4 -left-1/3 aspect-square w-3/4 rounded-full bg-navy-500/30 blur-3xl" />
        <div className="absolute -right-1/6 -bottom-1/3 aspect-square w-2/3 rounded-full bg-green-700/15 blur-3xl" />
      </div>
      {children}
    </div>
  );
}

/** A card on the glass panel: see-through, blurred, a hairline rim and a faint top highlight like the edge of glass. */
export const glassTile = "rounded-2xl border border-white/10 bg-white/[0.06] shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-md";

/** The small label above a BrandPanel's figure, in plain words. */
export function PanelEyebrow({ id, children }: { id?: string; children: string }) {
  return (
    <p id={id} className="text-sm text-navy-200">
      {children}
    </p>
  );
}

/** Gain and loss colours on navy: a gain is white (no green text on navy), a loss `danger-300`. The sign and the word carry the meaning. */
export const onDarkTone = (cents: number) => (cents > 0 ? "text-white" : cents < 0 ? "text-danger-300" : "text-navy-100");
