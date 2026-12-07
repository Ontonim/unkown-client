import type { Metadata } from "next";
import { Suspense } from "react";
import { getWalletSummary } from "@/lib/api/investor-data";
import { getDepositOptions, getWithdrawalAddresses } from "@/lib/api/wallet-data";
import { newAddressHref, WITHDRAW_PATH } from "@/lib/wallet/withdraw";
import { AppPage } from "@/components/app-shell/AppShell";
import { PageHeader, TaskLayout } from "@/components/app-shell/PageLayout";
import { WithdrawAside } from "@/components/wallet/WalletAsides";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ButtonLink, EmptyState, ErrorState } from "@/components/ui";
import { WithdrawFlow } from "@/components/wallet/WithdrawFlow";
import { WithdrawSkeleton } from "@/components/skeletons/ScreenSkeletons";

export const metadata: Metadata = { title: "Withdraw · Wallet" };

export default function WithdrawPage() {
  return (
    <AppPage>
      <PageHeader back={{ href: "/app/wallet", label: "Wallet" }} title="Withdraw" intro="Send money to your own crypto wallet as USDT or USDC." />
      <TaskLayout className="mt-6" aside={<WithdrawAside />}>
        <Suspense fallback={<WithdrawSkeleton />}>
          <SignedIn path={WITHDRAW_PATH}>{() => <WithdrawData />}</SignedIn>
        </Suspense>
      </TaskLayout>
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
