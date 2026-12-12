"use client";

import Link from "next/link";
import { currency } from "@/data/site";
import { useLiveActivity } from "@/hooks/home/useHome";
import type { LiveSnapshot } from "@/types/live";

const money = new Intl.NumberFormat(currency.locale, { style: "currency", currency: currency.code, maximumFractionDigits: 0 });

/** What happened on Unisonex today, as a sentence, updating while Home is open. Figures flash when they change. */
export function LiveStripView({ initial }: { initial: LiveSnapshot }) {
  const { live, changed } = useLiveActivity(initial);
  const investors = live.investorsToday;
  const flash = changed > 0 ? "-mx-0.5 rounded px-0.5 motion-safe:animate-flash" : "";
  // A quiet day: "0 investors have put in $0" reads as a dead platform, so say only what did happen.
  const quiet = investors === 0 && live.committedToday === 0;
  if (quiet && !live.nextClosing && live.events.length === 0) return null;

  return (
    <section aria-label="Today on Unisonex" className="space-y-2 rounded-3xl border border-sand-200 bg-white px-5 py-4 shadow-[0_8px_24px_-18px_rgb(11_31_58/0.25)]">
      <p aria-hidden="true" className="label-mono inline-flex items-center gap-2 text-green-700">
        <span className="relative inline-flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex size-2 rounded-full bg-green-500" />
        </span>
        Live today
      </p>
      {(!quiet || live.nextClosing) && (
        <p className="text-[15px] leading-relaxed text-ink-700">
          {!quiet && (
            <>
              Today,{" "}
              <span key={`i${changed}`} className={`tabular font-semibold text-ink-900 ${flash}`}>
                {investors.toLocaleString(currency.locale)}
              </span>{" "}
              {investors === 1 ? "investor has" : "investors have"} put in{" "}
              <span key={`m${changed}`} className={`tabular font-semibold text-ink-900 ${flash}`}>
                {money.format(live.committedToday)}
              </span>
              .{" "}
            </>
          )}
          {live.nextClosing && (
            <>
              <Link href="/app/explore?sort=ending_soon" className="font-semibold text-navy-700 underline-offset-4 hover:underline">
                {live.nextClosing.name}
              </Link>{" "}
              closes next, <span className="tabular">{live.nextClosing.fundedPercent}%</span> funded.
            </>
          )}
        </p>
      )}
      {live.events.length > 0 && (
        <ul className="space-y-0.5 border-t border-sand-100 pt-2 text-sm text-ink-500" aria-live="polite">
          {live.events.slice(0, 2).map((e) => (
            <li key={e.id} className="truncate motion-safe:animate-fade-in">
              {e.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
