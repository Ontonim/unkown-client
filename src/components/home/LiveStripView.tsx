"use client";

import Link from "next/link";
import { currency } from "@/data/site";
import { useLiveActivity } from "@/hooks/home/useHome";
import type { LiveSnapshot } from "@/types/live";

const money = new Intl.NumberFormat(currency.locale, { style: "currency", currency: currency.code, maximumFractionDigits: 0 });

/** What happened on Vestora today, as a sentence, updating while Home is open. Figures flash when they change. */
export function LiveStripView({ initial }: { initial: LiveSnapshot }) {
  const { live, changed } = useLiveActivity(initial);
  const investors = live.investorsToday;
  const flash = changed > 0 ? "-mx-0.5 rounded px-0.5 motion-safe:animate-flash" : "";

  return (
    <section aria-label="Today on Vestora" className="rounded-2xl bg-sand-50 px-5 py-4">
      <p className="text-[15px] leading-relaxed text-ink-700">
        <span aria-hidden="true" className="relative mr-2 inline-flex size-2 -translate-y-px align-middle">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-500 opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex size-2 rounded-full bg-lime-500" />
        </span>
        Today,{" "}
        <span key={`i${changed}`} className={`tabular font-semibold text-ink-900 ${flash}`}>
          {investors.toLocaleString(currency.locale)}
        </span>{" "}
        {investors === 1 ? "investor has" : "investors have"} put in{" "}
        <span key={`m${changed}`} className={`tabular font-semibold text-ink-900 ${flash}`}>
          {money.format(live.committedToday)}
        </span>
        .
        {live.nextClosing && (
          <>
            {" "}
            <Link href="/app/explore?sort=ending_soon" className="font-semibold text-pine-700 underline-offset-4 hover:underline">
              {live.nextClosing.name}
            </Link>{" "}
            closes next, <span className="tabular">{live.nextClosing.fundedPercent}%</span> funded.
          </>
        )}
      </p>
      {live.events.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-sm text-ink-500" aria-live="polite">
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
