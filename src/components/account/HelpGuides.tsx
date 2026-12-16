"use client";

import type { ReactNode } from "react";
import { brand, currency, diligenceStages, investorSteps, payoutFeePercent, withdrawalFeePercent } from "@/data/site";
import { faqs } from "@/data/faqs";
import { useSelected } from "@/hooks/ui/useUi";
import { formatCents, formatMoney } from "@/lib/utils/format";
import { Icon, Sheet, type IconName } from "@/components/ui";
import { FaqAccordion } from "@/components/shared/FaqList";
import { planLines } from "@/components/invest/PlanPicker";
import { planLabels } from "@/components/products/planLabels";

type GuideKey = "works" | "plans" | "fees" | "checks" | "faq";

const guides: { key: GuideKey; title: string; body: string; icon: IconName }[] = [
  { key: "works", title: "How Unisonex works", body: "How your money reaches a business abroad, and how it comes back.", icon: "globe" },
  { key: "plans", title: "Low risk or High risk?", body: "Locked for 7 or 15 days, or back in 24 hours with a profit or a loss.", icon: "scale" },
  { key: "fees", title: "What we charge", body: "Two fees, both only on profit.", icon: "coins" },
  { key: "checks", title: "How we check a business", body: "What every company goes through before it's listed.", icon: "shield" },
];

/** Of $100 of profit: what reaches the wallet, and what reaches the investor if they withdraw it all. */
const keptInWallet = 100 - payoutFeePercent;
const keptWithdrawn = keptInWallet * (1 - withdrawalFeePercent / 100);
const dollars = (value: number) => formatCents(Math.floor(value * 100), currency.code);

/** The investor questions; the company ones live on the company pages. */
const investorFaqs = faqs.filter((f) => f.category !== "Companies");

function HowItWorks() {
  return (
    <ol className="space-y-5">
      {investorSteps.map((s, i) => (
        <li key={s.title} className="flex gap-3.5">
          <span className="tabular flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-white">
            {i + 1}
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink-900">{s.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-500">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Plans() {
  return (
    <div className="space-y-3">
      {(["low_risk", "high_risk"] as const).map((plan) => {
        const p = planLines[plan];
        const high = plan === "high_risk";
        return (
          <div key={plan} className="rounded-2xl border border-sand-200 p-4">
            <div className="flex items-center gap-3">
              <span
                className={
                  high
                    ? "flex size-10 shrink-0 items-center justify-center rounded-xl bg-caution-50 text-caution-700"
                    : "flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-green-400"
                }
              >
                <Icon name={p.icon} className="size-5" />
              </span>
              <div>
                <p className="text-[15px] font-semibold text-ink-900">{planLabels[plan]}</p>
                <p className="text-[13px] text-ink-500">{p.time}</p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink-700">{p.line}</p>
            <p className={high ? "mt-2 text-[13px] font-semibold text-caution-700" : "mt-2 text-[13px] font-semibold text-green-700"}>
              {p.tag}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function Fees() {
  const rows: [string, string][] = [
    [`${payoutFeePercent}%`, "of the profit, when an investment pays out"],
    [`${withdrawalFeePercent}%`, "of the profit part, when you withdraw it"],
  ];
  return (
    <div>
      <dl className="divide-y divide-sand-200 rounded-2xl border border-sand-200">
        {rows.map(([value, label]) => (
          <div key={label} className="flex items-baseline gap-4 px-4 py-3.5">
            <dt className="display tabular w-16 shrink-0 text-2xl text-ink-900">{value}</dt>
            <dd className="text-sm text-ink-700">{label}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm leading-relaxed text-ink-500">
        Nothing to open an account, add money or invest. If an investment makes a loss, we take nothing.
      </p>
      <p className="mt-3 rounded-2xl bg-sand-50 px-4 py-3 text-sm leading-relaxed text-ink-700">
        On {formatMoney(100)} of profit, <span className="tabular font-semibold">{dollars(keptInWallet)}</span> reaches your
        wallet, and <span className="tabular font-semibold">{dollars(keptWithdrawn)}</span> reaches you if you withdraw
        it all, before the network fee.
      </p>
    </div>
  );
}

function Checks() {
  return (
    <ol className="space-y-5">
      {diligenceStages.map((s, i) => (
        <li key={s.title} className="flex gap-3.5">
          <span className="tabular flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-50 text-sm font-semibold text-navy-700">
            {i + 1}
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink-900">
              {s.title} <span className="text-[13px] font-normal text-ink-500">· {s.duration}</span>
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-500">{s.summary}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Faq() {
  return <FaqAccordion items={investorFaqs} />;
}

const sheets: Record<GuideKey, { title: string; body: () => ReactNode }> = {
  works: { title: "How Unisonex works", body: HowItWorks },
  plans: { title: "Low risk or High risk?", body: Plans },
  fees: { title: "What we charge", body: Fees },
  checks: { title: "How we check a business", body: Checks },
  faq: { title: "Questions and answers", body: Faq },
};

/**
 * Account → Help and guides: four short guides for new investors (one card of
 * rows on phones, two columns on wider screens), then who to reach and when.
 * Each guide opens in a sheet over the page, so reading never leaves the app.
 */
export function HelpGuides() {
  const { selected, select, clear } = useSelected<GuideKey>();
  const sheet = selected ? sheets[selected] : null;
  const Body = sheet?.body;

  return (
    <section aria-labelledby="learn-title">
      <h2 id="learn-title" className="text-[17px] font-semibold tracking-[-0.015em] text-ink-900 lg:text-lg">
        Guides for new investors
      </h2>
      <ul className="mt-3 divide-y divide-sand-200 overflow-hidden rounded-3xl border border-sand-200 bg-white sm:grid sm:grid-cols-2 sm:divide-y-0 sm:gap-px sm:bg-sand-200">
        {guides.map((g) => (
          <li key={g.key} className="bg-white">
            <button
              type="button"
              onClick={() => select(g.key)}
              aria-haspopup="dialog"
              className="group flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-sand-50"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
                <Icon name={g.icon} className="size-5" strokeWidth={1.7} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium text-ink-900">{g.title}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-500">{g.body}</span>
              </span>
              <Icon name="chevronRight" className="size-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5" />
            </button>
          </li>
        ))}
      </ul>
      {/* Help: who to reach and when, with the two ways in as buttons. */}
      <div className="mt-4 rounded-3xl bg-sand-50 p-4 sm:flex sm:items-center sm:gap-4 sm:p-5">
        <div className="flex items-start gap-3.5 sm:flex-1">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white text-navy-700 shadow-[0_1px_2px_rgb(11_31_58/0.06)]">
            <Icon name="mail" className="size-5" strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink-900">Still stuck?</p>
            <p className="mt-0.5 text-[13px] leading-snug text-ink-500">
              Our team replies {brand.hours}.
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-0 sm:flex sm:shrink-0">
          <button
            type="button"
            onClick={() => select("faq")}
            aria-haspopup="dialog"
            className="inline-flex h-11 items-center justify-center rounded-full border border-sand-200 bg-white px-4 text-sm font-semibold text-ink-900 transition-colors hover:border-navy-300"
          >
            Read the FAQ
          </button>
          <a
            href={`mailto:${brand.supportEmail}`}
            title={brand.supportEmail}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-navy-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-navy-700"
          >
            Email support
          </a>
        </div>
      </div>

      <Sheet
        open={sheet !== null}
        onClose={clear}
        title={sheet?.title ?? ""}
        footer={
          <button
            type="button"
            onClick={clear}
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-navy-900 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700"
          >
            Got it
          </button>
        }
      >
        {Body && <Body />}
      </Sheet>
    </section>
  );
}
