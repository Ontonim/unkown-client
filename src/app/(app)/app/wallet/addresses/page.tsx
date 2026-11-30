import type { Metadata } from "next";
import { Suspense } from "react";
import { getWithdrawalAddresses } from "@/lib/api/wallet-data";
import { ADDRESSES_PATH } from "@/lib/wallet/withdraw";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ErrorState, Skeleton } from "@/components/ui";
import { AddressList } from "@/components/wallet/AddressList";

export const metadata: Metadata = { title: "Withdrawal addresses · Wallet" };

export default function AddressesPage() {
  return (
    <AppPage>
      <div className="mx-auto max-w-xl">
        <BackLink fallback="/app/wallet" label="Wallet" />
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-900">Withdrawal addresses</h1>
        <p className="mt-1.5 text-[15px] text-ink-500">We only send money to these wallets.</p>
        <div className="mt-4">
          <Suspense fallback={<AddressesSkeleton />}>
            <SignedIn path={ADDRESSES_PATH}>{() => <AddressesData />}</SignedIn>
          </Suspense>
        </div>
      </div>
    </AppPage>
  );
}

async function AddressesData() {
  const res = await getWithdrawalAddresses();
  if (!res.ok) return <ErrorState title="Your addresses didn't load" message={res.error.message} />;
  return <AddressList initial={res.data} />;
}

function AddressesSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1].map((i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}
