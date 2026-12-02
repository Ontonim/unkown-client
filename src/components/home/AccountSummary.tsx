import { getWalletSummary } from "@/lib/api/investor-data";
import { formatCents } from "@/lib/utils/format";
import Link from "next/link";
import { ErrorState, Skeleton } from "@/components/ui";

/** Inside the dark Home panel: total account value and what is free to use. */
export async function AccountSummary() {
  const res = await getWalletSummary();
  if (!res.ok) return <ErrorState title="Your balance didn't load" message={res.error.message} className="rounded-2xl bg-white" />;

  const w = res.data;
  return (
    <div aria-labelledby="account-value" role="group">
      <p id="account-value" className="text-sm text-pine-200">Total account value</p>
      <p className="tabular mt-2 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">{formatCents(w.totalCents, w.currency)}</p>
      <p className="mt-2 text-sm text-pine-100">
        <span className="tabular font-semibold text-white">{formatCents(w.availableCents, w.currency)}</span> available to invest or withdraw.{" "}
        <Link href="/app/portfolio" className="font-medium text-lime-400 underline-offset-4 hover:underline">
          See portfolio
        </Link>
      </p>
    </div>
  );
}

export function AccountSummarySkeleton() {
  return (
    <div className="rounded-3xl bg-pine-900 p-6 sm:p-8">
      <Skeleton className="h-3 w-24 bg-white/10!" />
      <Skeleton className="mt-3 h-8 w-52 bg-white/10!" />
      <div className="mt-6 border-t border-white/10 pt-6">
        <Skeleton className="h-3 w-32 bg-white/10!" />
        <Skeleton className="mt-3 h-10 w-48 bg-white/10!" />
      </div>
    </div>
  );
}
