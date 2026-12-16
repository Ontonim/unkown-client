import type { Metadata } from "next";
import { Suspense } from "react";
import { getDepositOptions } from "@/lib/api/wallet-data";
import { investPath } from "@/lib/invest/invest";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import { depositHref, parseDepositQuery, type DepositQuery } from "@/lib/wallet/deposit";
import type { KycStatus } from "@/types/auth";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { TaskLayout } from "@/components/app-shell/PageLayout";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ButtonLink, EmptyState, ErrorState } from "@/components/ui";
import { DepositFlow } from "@/components/wallet/DepositFlow";
import { DepositAside } from "@/components/wallet/WalletAsides";
import { DepositSkeleton } from "@/components/skeletons/ScreenSkeletons";

export const metadata: Metadata = { title: "Deposit · Wallet" };

export default function DepositPage({ searchParams }: PageProps<"/app/wallet/deposit">) {
  return (
    <AppPage>
      {/* The intro is for choosing; on the address step that screen's own heading says what to send. */}
      <div className="group/deposit">
        <Suspense fallback={<BackLink fallback="/app/wallet" label="Wallet" />}>
          <DepositBack searchParams={searchParams} />
        </Suspense>
        {/* Phones show "Deposit" in the top bar already. */}
        <h1 className="sr-only lg:not-sr-only lg:mt-2 lg:block lg:text-2xl lg:font-semibold lg:tracking-[-0.02em] lg:text-ink-900">Deposit</h1>
        <p className="mt-2 max-w-[40rem] text-[15px] text-ink-500 group-has-[[data-step=address]]/deposit:hidden lg:mt-1.5">
          Add money by sending USDT from your own crypto wallet or exchange.
        </p>
        <TaskLayout className="mt-6" aside={<DepositAside />}>
          <Suspense fallback={<DepositSkeleton />}>
            <DepositLoader searchParams={searchParams} />
          </Suspense>
        </TaskLayout>
      </div>
    </AppPage>
  );
}

/** From Invest, Back returns to the investment (with the amount kept); otherwise to the wallet. */
async function DepositBack({ searchParams }: { searchParams: PageProps<"/app/wallet/deposit">["searchParams"] }) {
  const { product } = parseDepositQuery(await searchParams);
  return product ? <BackLink fallback={investPath(product)} label="Back to invest" /> : <BackLink fallback="/app/wallet" label="Wallet" />;
}

async function DepositLoader({ searchParams }: { searchParams: PageProps<"/app/wallet/deposit">["searchParams"] }) {
  const query = parseDepositQuery(await searchParams);
  return <SignedIn path={depositHref(query)}>{(user) => <DepositData kycStatus={user.kycStatus} query={query} />}</SignedIn>;
}

async function DepositData({ kycStatus, query }: { kycStatus: KycStatus; query: DepositQuery }) {
  // Flow F6: money comes in only after the identity check is approved.
  if (kycStatus !== "approved") {
    return (
      <EmptyState
        icon="fingerprint"
        title={kycStatus === "pending" ? "We're checking your identity" : "Verify your identity to add money"}
        action={<ButtonLink href={IDENTITY_PATH}>{kycStatus === "pending" ? "See your identity check" : "Start identity check"}</ButtonLink>}
      >
        {kycStatus === "pending"
          ? "You can deposit as soon as we've checked your details. We'll let you know."
          : "The law asks us to know who our investors are. It takes about 3 minutes."}
      </EmptyState>
    );
  }

  const res = await getDepositOptions();
  if (!res.ok) return <ErrorState title="Deposits didn't load" message={res.error.message} />;
  return <DepositFlow currency={res.data.currency} options={res.data.options} query={query} />;
}
