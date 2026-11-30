import type { Metadata } from "next";
import { Suspense } from "react";
import { getDepositOptions } from "@/lib/api/wallet-data";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import { depositHref, parseDepositQuery, type DepositQuery } from "@/lib/wallet/deposit";
import type { KycStatus } from "@/types/auth";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { DepositFlow } from "@/components/wallet/DepositFlow";

export const metadata: Metadata = { title: "Deposit · Wallet" };

export default function DepositPage({ searchParams }: PageProps<"/app/wallet/deposit">) {
  return (
    <AppPage>
      <div className="mx-auto max-w-xl">
        <BackLink fallback="/app/wallet" label="Wallet" />
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-900">Deposit</h1>
        <p className="mt-1.5 text-[15px] text-ink-500">Add money by sending USDT or USDC from your own crypto wallet or exchange.</p>
        <div className="mt-6">
          <Suspense fallback={<DepositSkeleton />}>
            <DepositLoader searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </AppPage>
  );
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

function DepositSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
      </div>
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    </div>
  );
}
