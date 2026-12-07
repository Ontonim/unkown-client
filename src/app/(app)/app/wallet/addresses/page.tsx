import type { Metadata } from "next";
import { Suspense } from "react";
import { getWithdrawalAddresses } from "@/lib/api/wallet-data";
import { ADDRESSES_PATH } from "@/lib/wallet/withdraw";
import { AppPage } from "@/components/app-shell/AppShell";
import { PageHeader, TaskLayout } from "@/components/app-shell/PageLayout";
import { AddressesAside } from "@/components/wallet/WalletAsides";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { AddressList } from "@/components/wallet/AddressList";
import { AddressesSkeleton } from "@/components/skeletons/ScreenSkeletons";

export const metadata: Metadata = { title: "Withdrawal addresses · Wallet" };

export default function AddressesPage() {
  return (
    <AppPage>
      <PageHeader back={{ href: "/app/wallet", label: "Wallet" }} title="Withdrawal addresses" intro="We only send money to these wallets." />
      <TaskLayout className="mt-4" aside={<AddressesAside />}>
        <Suspense fallback={<AddressesSkeleton />}>
          <SignedIn path={ADDRESSES_PATH}>{() => <AddressesData />}</SignedIn>
        </Suspense>
      </TaskLayout>
    </AppPage>
  );
}

async function AddressesData() {
  const res = await getWithdrawalAddresses();
  if (!res.ok) return <ErrorState title="Your addresses didn't load" message={res.error.message} />;
  return <AddressList initial={res.data} />;
}
