import { formatMoney, formatNumber } from "@/lib/utils/format";
import { Icon, Monogram } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/* SAMPLE company dashboard for the /companies hero — replace with real screenshots before launch. */
const stages = [
  { label: "Application", state: "done", note: "Received 3 Mar" },
  { label: "Documents", state: "done", note: "24 of 24 uploaded" },
  { label: "Diligence", state: "done", note: "Report shared with you" },
  { label: "Committee", state: "done", note: "Approved with conditions" },
  { label: "Live round", state: "current", note: "Raising from investors" },
  { label: "Funds released", state: "next", note: "When the target is met" },
] as const;

const round = { target: 1_200_000, committed: 912_000, investors: 418, daysLeft: 12 };

/** What a company sees while its round is open: review stages and money committed so far. */
export function RaisePreview() {
  const pct = Math.round((round.committed / round.target) * 100);

  return (
    <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-ink-900/10 bg-white shadow-lift">
      <div className="flex items-center justify-between gap-3 border-b border-ink-900/10 px-5 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Monogram className="size-5 shrink-0" />
          <p className="label-mono truncate text-ink-900">Your raise · Northwind Agritech</p>
        </div>
        <p className="label-mono shrink-0 text-ink-400">Sample</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.1fr]">
        {/* Stages */}
        <ol className="border-b border-ink-900/10 px-5 py-4 sm:border-r sm:border-b-0">
          {stages.map((s, i) => (
            <li key={s.label} className="relative flex gap-3 pb-4 last:pb-0">
              {i < stages.length - 1 && (
                <span
                  className={cn(
                    "absolute top-5 left-[9px] h-[calc(100%-1rem)] w-px",
                    s.state === "done" ? "bg-navy-900" : "bg-ink-900/15",
                  )}
                />
              )}
              <span
                className={cn(
                  "relative flex size-[19px] shrink-0 items-center justify-center rounded-full border",
                  s.state === "done" && "border-navy-900 bg-navy-900 text-white",
                  s.state === "current" && "border-navy-900 bg-green-400",
                  s.state === "next" && "border-ink-900/20 bg-white",
                )}
              >
                {s.state === "done" && <Icon name="check" className="size-3" strokeWidth={3} />}
                {s.state === "current" && <span className="size-1.5 rounded-full bg-navy-900" />}
              </span>
              <span className="min-w-0">
                <span className={cn("block text-[13px]", s.state === "next" ? "text-ink-500" : "font-medium text-ink-900")}>
                  {s.label}
                </span>
                <span className="block text-[11px] text-ink-400">{s.note}</span>
              </span>
            </li>
          ))}
        </ol>

        {/* Round */}
        <div className="px-5 py-4">
          <p className="label-mono text-ink-400">Committed by investors</p>
          <p className="mt-2 text-4xl tracking-[-0.03em] text-ink-900 tabular">{formatMoney(round.committed)}</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand-100">
            <div className="grow-x-in h-full rounded-full bg-navy-900" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-ink-500 tabular">
            {pct}% of {formatMoney(round.target)} · {round.daysLeft} days left
          </p>

          <dl className="mt-5 space-y-2.5 border-t border-ink-900/10 pt-4 text-[13px]">
            {[
              ["Investors in the round", formatNumber(round.investors)],
              ["New shareholders", "1 (Unisonex)"],
              ["Money arrives as", "One transfer at close"],
              ["First report due", "30 Jun"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4">
                <dt className="text-ink-500">{label}</dt>
                <dd className="text-right text-ink-900 tabular">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
