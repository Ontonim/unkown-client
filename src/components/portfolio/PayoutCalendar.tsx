"use client";

import Link from "next/link";
import { useNow } from "@/hooks/shared/useNow";
import { useChoice } from "@/hooks/ui/useUi";
import { investmentHref } from "@/lib/portfolio/portfolio";
import { formatCents } from "@/lib/utils/format";
import type { Investment } from "@/types/investment";
import { LinkPendingChevron } from "@/components/ui";
import { planLabels } from "@/components/products/planLabels";
import { cn } from "@/lib/utils/cn";
import { APP_TIME_ZONE, zoneDate, zoneStartOfDay } from "@/lib/utils/time";

const DAY = 86_400_000;
const DAYS_SHOWN = 7;

type Day = { start: number; cents: number; items: Investment[] };

const startOfDay = zoneStartOfDay;
const tz = { timeZone: APP_TIME_ZONE } as const;

function dayLabel(dayStart: number, today: number): string {
  if (dayStart === today) return "Today";
  if (dayStart === today + DAY) return "Tmrw";
  return new Date(dayStart).toLocaleDateString(undefined, { weekday: "short", ...tz });
}

function dayHeading(dayStart: number, today: number): string {
  const date = new Date(dayStart).toLocaleDateString(undefined, { day: "numeric", month: "short", ...tz });
  if (dayStart === today) return `Today, ${date}`;
  if (dayStart === today + DAY) return `Tomorrow, ${date}`;
  return new Date(dayStart).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short", ...tz });
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...tz });

/**
 * The next seven days, in Bangladesh time. Days with money
 * coming back are buttons: tap one to see what comes back that day and
 * when, each opening its investment. Days with nothing are plain, so nothing
 * looks tappable that isn't. Amounts are what was invested, not a promise.
 */
export function PayoutCalendar({ investments }: { investments: Investment[] }) {
  const now = useNow(60_000);
  const { value: picked, choose: setPicked } = useChoice<number | null>(null);
  if (now === null) return null;

  const today = startOfDay(now);
  const days: Day[] = Array.from({ length: DAYS_SHOWN }, (_, i) => ({ start: today + i * DAY, cents: 0, items: [] }));
  let currency: string | null = null;
  for (const inv of investments) {
    const due = Date.parse(inv.maturesAt);
    if (inv.status !== "active" || due <= now) continue;
    const day = days[Math.round((startOfDay(due) - today) / DAY)];
    if (!day) continue;
    day.cents += inv.amountCents;
    day.items.push(inv);
    currency ??= inv.currency;
  }
  if (!currency) return null;
  const money = (cents: number) => formatCents(cents, currency!);
  const total = days.reduce((s, d) => s + d.cents, 0);
  // The tapped day, or the first day with something coming back.
  const selected = days.find((d) => d.start === picked && d.items.length > 0) ?? days.find((d) => d.items.length > 0)!;
  const items = [...selected.items].sort((a, b) => Date.parse(a.maturesAt) - Date.parse(b.maturesAt));

  return (
    <section aria-labelledby="calendar-title" className="rounded-2xl border border-sand-200">
      <div className="p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="calendar-title" className="text-[15px] font-semibold text-ink-900">
            Coming back this week
          </h2>
          <p className="tabular text-sm font-semibold text-ink-900">{money(total)}</p>
        </div>
        <p className="mt-0.5 text-xs text-ink-500">Tap a marked day to see what comes back.</p>

        <ol className="mt-3 grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const label = dayLabel(d.start, today);
            const date = zoneDate(d.start);
            if (d.items.length === 0) {
              return (
                <li key={d.start} className="flex min-w-0 flex-col items-center rounded-xl py-2 text-center text-ink-400">
                  <span className="text-[11px]">{label}</span>
                  <span className="tabular text-sm">{date}</span>
                  <span aria-hidden="true" className="mt-1 size-1.5" />
                  <span className="sr-only">nothing due</span>
                </li>
              );
            }
            const on = d.start === selected.start;
            return (
              <li key={d.start} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(d.start)}
                  className={cn(
                    "flex min-h-14 w-full flex-col items-center rounded-xl border py-2 text-center transition-[background-color,border-color,transform] duration-150 active:scale-95",
                    on ? "border-navy-900 bg-navy-900 text-white" : "border-navy-300 bg-navy-50 text-navy-900 hover:border-navy-900",
                  )}
                >
                  <span className={cn("text-[11px]", on ? "text-navy-100" : "text-navy-700")}>{label}</span>
                  <span className="tabular text-sm font-semibold">{date}</span>
                  <span aria-hidden="true" className={cn("mt-1 size-1.5 rounded-full", on ? "bg-green-400" : "bg-navy-500")} />
                  <span className="sr-only">
                    , {d.items.length} {d.items.length === 1 ? "investment" : "investments"}, {money(d.cents)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* What comes back on the chosen day. */}
      <div key={selected.start} className="border-t border-sand-200 motion-safe:animate-fade-in" aria-live="polite">
        <p className="flex items-baseline justify-between gap-3 px-4 pt-3 text-sm">
          <span className="font-semibold text-ink-900">{dayHeading(selected.start, today)}</span>
          <span className="tabular text-ink-500">
            {items.length} {items.length === 1 ? "investment" : "investments"} · {money(selected.cents)}
          </span>
        </p>
        <ul className="mt-1 pb-1">
          {items.map((inv) => (
            <li key={inv.id}>
              <Link href={investmentHref(inv.id)} className="flex min-h-12 items-center gap-3 px-4 py-2 transition-colors hover:bg-navy-50/60">
                <span className="tabular w-16 shrink-0 text-xs font-medium text-ink-700">{timeOf(inv.maturesAt)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink-900">{inv.product.name}</span>
                  <span className="block text-xs text-ink-500">{planLabels[inv.plan]}</span>
                </span>
                <span className="tabular shrink-0 text-sm font-semibold text-ink-900">{money(inv.amountCents)}</span>
                <LinkPendingChevron />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <p className="border-t border-sand-200 px-4 py-2 text-xs text-ink-500">Amounts are what you put in. The result can be more or less.</p>
    </section>
  );
}
