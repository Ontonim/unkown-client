import type { Metadata } from "next";
import { Suspense } from "react";
import { getWalletSummary } from "@/lib/api/investor-data";
import { getDepositOptions, getWithdrawalAddresses } from "@/lib/api/wallet-data";
import { newAddressHref, WITHDRAW_PATH } from "@/lib/wallet/withdraw";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { WithdrawFlow } from "@/components/wallet/WithdrawFlow";

export const metadata: Metadata = { title: "Withdraw · Wallet" };

export default function WithdrawPage() {
  return (
    <AppPage>
      <div className="mx-auto max-w-xl">
        <BackLink fallback="/app/wallet" label="Wallet" />
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-900">Withdraw</h1>
        <p className="mt-1.5 text-[15px] text-ink-500">Send money to your own crypto wallet as USDT or USDC.</p>
        <div className="mt-6">
          <Suspense fallback={<WithdrawSkeleton />}>
            <SignedIn path={WITHDRAW_PATH}>{() => <WithdrawData />}</SignedIn>
          </Suspense>
        </div>
      </div>
    </AppPage>
  );
}

async function WithdrawData() {
  const [summary, addresses, options] = await Promise.all([getWalletSummary(), getWithdrawalAddresses(), getDepositOptions()]);
  const failed = [summary, addresses, options].find((r) => !r.ok);
  if (failed && !failed.ok) return <ErrorState title="Withdrawals didn't load" message={failed.error.message} />;
  if (!summary.ok || !addresses.ok || !options.ok) return null;

  if (addresses.data.length === 0) {
    return (
      <EmptyState icon="wallet" title="Add a withdrawal address first" action={<ButtonLink href={newAddressHref("withdraw")}>Add a withdrawal address</ButtonLink>}>
        We only send money to a wallet you have saved and confirmed with a code. New addresses can be used 24 hours after you add them.
      </EmptyState>
    );
  }
  if (summary.data.availableCents <= 0) {
    return (
      <EmptyState icon="coins" title="Nothing to withdraw yet" action={<ButtonLink href="/app/wallet" variant="secondary">Back to wallet</ButtonLink>}>
        Money shows as Available once it is out of an investment. Your wallet shows when the next payout or unlock is.
      </EmptyState>
    );
  }
  return <WithdrawFlow summary={summary.data} addresses={addresses.data} options={options.data.options} />;
}

function WithdrawSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
      <Skeleton className="h-12 w-full" />
    </div>
  );
}
