import { getWalletSummary } from "@/lib/api/investor-data";
import { formatCents } from "@/lib/utils/format";
import { ButtonLink, ErrorState, Skeleton } from "@/components/ui";

/** Top of Home: total account value and what is free to use. */
export async function AccountSummary() {
  const res = await getWalletSummary();
  if (!res.ok) return <ErrorState title="Your balance didn't load" message={res.error.message} className="rounded-2xl border border-sand-200" />;

  const w = res.data;
  return (
    <section aria-labelledby="account-value" className="rounded-2xl border border-sand-200 p-5">
      <p id="account-value" className="label-mono text-ink-400">Total account value</p>
      <p className="tabular mt-1 text-3xl font-semibold tracking-[-0.02em] text-ink-900">{formatCents(w.totalCents, w.currency)}</p>
      <p className="mt-1 text-sm text-ink-500">
        <span className="tabular font-medium text-ink-900">{formatCents(w.availableCents, w.currency)}</span> available
      </p>
      <ButtonLink href="/app/wallet" variant="secondary" className="mt-5 w-full sm:w-auto">
        Open wallet
      </ButtonLink>
    </section>
  );
}

export function AccountSummarySkeleton() {
  return (
    <div className="rounded-2xl border border-sand-200 p-5">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="mt-3 h-8 w-44" />
      <Skeleton className="mt-3 h-4 w-28" />
      <Skeleton className="mt-5 h-11 w-full rounded-full sm:w-36" />
    </div>
  );
}
