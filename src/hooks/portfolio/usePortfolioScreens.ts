"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAutoRenew } from "@/hooks/invest/useInvest";
import { UNSURE, useCancelFlow } from "@/hooks/invest/useInvestScreens";
import { useNow } from "@/hooks/shared/useNow";
import { useInvestments } from "@/hooks/portfolio/usePortfolio";
import { investmentPhase, portfolioPath, recheckPlan, serverPhase, timelineSteps } from "@/lib/portfolio/portfolio";
import type { Page } from "@/types/browse";
import type { Investment, InvestmentEvent, InvestmentFilter } from "@/types/investment";

/**
 * State for the Portfolio screens (flow F8 in docs/investor-app-plan.md). The
 * components in src/components/portfolio only render what these return.
 */

/** What a first page shows, as a string: equal pages compare equal even when they are new objects. */
const pageSignature = (page: Page<Investment>) =>
  `${page.nextCursor}|${page.data.map((i) => `${i.id}:${i.status}:${i.currentValueCents}:${i.autoRenew}`).join(",")}`;

/** A Portfolio tab: the list with Show more, and the tab (kept in the URL). */
export function usePortfolioList(filter: InvestmentFilter, initial: Page<Investment>) {
  const router = useRouter();
  const { load, pending } = useInvestments();
  const [items, setItems] = useState(initial.data);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [error, setError] = useState<string | null>(null);

  // Pull to refresh sends a new first page: when it differs, show it instead of the list built so far.
  const signature = pageSignature(initial);
  const [shownFrom, setShownFrom] = useState(signature);
  if (shownFrom !== signature) {
    setShownFrom(signature);
    setItems(initial.data);
    setCursor(initial.nextCursor);
    setError(null);
  }

  async function more() {
    if (!cursor) return;
    const res = await load(filter, cursor);
    if (!res.ok) return setError(res.error.message);
    setError(null);
    setItems((prev) => [...prev, ...res.data.data]);
    setCursor(res.data.nextCursor);
  }

  // The tapped tab lights up at once and the list dims while the new one loads, so a tap never looks ignored.
  const [switching, startSwitch] = useTransition();
  const [asked, setAsked] = useState<InvestmentFilter | null>(null);
  const showFilter = (next: InvestmentFilter) => {
    setAsked(next);
    startSwitch(() => router.replace(portfolioPath(next), { scroll: false }));
  };
  const shownFilter = switching && asked ? asked : filter;

  return { items, cursor, error, pending, more, showFilter, shownFilter, switching };
}

export const RENEW_UNSURE_MESSAGE = "We couldn't change auto-renew. Try again.";

/**
 * The auto-renew switch. It moves at once and moves back if the API says no.
 * It can change while the money is still working (active or calculating).
 */
export function useAutoRenewSwitch(investment: Investment) {
  const { setAutoRenew, pending } = useAutoRenew();
  const [on, setOn] = useState(investment.autoRenew);
  const [seen, setSeen] = useState(investment.autoRenew);
  const [error, setError] = useState<string | null>(null);
  if (investment.autoRenew !== seen) {
    setSeen(investment.autoRenew);
    setOn(investment.autoRenew);
  }

  async function toggle(next: boolean) {
    setError(null);
    setOn(next);
    const res = await setAutoRenew(investment.id, next);
    if (res.ok) return setOn(res.data.autoRenew);
    setOn(!next);
    setError(UNSURE.has(res.error.code) ? RENEW_UNSURE_MESSAGE : res.error.message);
  }

  const canChange = investment.status === "active" || investment.status === "calculating";
  return { on, canChange, pending, error, toggle };
}

/**
 * The investment page: everything from the cancel flow, where the investment
 * is by the viewer's clock, and the timeline. (The auto-renew switch keeps
 * its own state: useAutoRenewSwitch.)
 * While the money is working it asks the server again when the countdown
 * ends, then every 30 seconds until the result is in.
 */
export function useInvestmentPage(initial: Investment, events: InvestmentEvent[] | null) {
  const router = useRouter();
  const cancel = useCancelFlow(initial);
  const { investment } = cancel;
  const now = useNow(1_000);
  const phase = now === null ? null : investmentPhase(investment, now);

  const { status, maturesAt } = investment;
  useEffect(() => {
    const plan = recheckPlan({ status, maturesAt }, Date.now());
    if (!plan) return;
    let every: number | undefined;
    const first = window.setTimeout(() => {
      router.refresh();
      every = window.setInterval(() => router.refresh(), plan.everyMs);
    }, plan.firstMs);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [status, maturesAt, router]);

  // Before the clock is known (server render), the server's status decides.
  const shown = phase ?? serverPhase(investment);
  const steps = events === null ? null : timelineSteps(events, investment, shown);

  return { ...cancel, phase: shown, steps };
}

/** Where one investment is by the viewer's clock, for a Portfolio row; the server's status until the clock is known. */
export function useInvestmentPhase(investment: Pick<Investment, "status" | "maturesAt" | "result">) {
  const now = useNow(1_000);
  return now === null ? serverPhase(investment) : investmentPhase(investment, now);
}
