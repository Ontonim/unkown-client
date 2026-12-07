import type { Metadata } from "next";
import { Suspense } from "react";
import { getDepositOptions } from "@/lib/api/wallet-data";
import { ADDRESSES_PATH, NEW_ADDRESS_PATH, WITHDRAW_PATH, newAddressHref } from "@/lib/wallet/withdraw";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { PageHeader, TaskLayout } from "@/components/app-shell/PageLayout";
import { AddressesAside } from "@/components/wallet/WalletAsides";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { AddressForm } from "@/components/wallet/AddressForm";
import { AddressFormSkeleton } from "@/components/skeletons/ScreenSkeletons";

export const metadata: Metadata = { title: "Add a withdrawal address · Wallet" };

export default function NewAddressPage({ searchParams }: PageProps<"/app/wallet/addresses/new">) {
  return (
    <AppPage>
      <Suspense fallback={<BackLink fallback={ADDRESSES_PATH} />}>
        <Back searchParams={searchParams} />
      </Suspense>
      <PageHeader className="mt-2" title="Add a withdrawal address" intro={<>The wallet we send your money to. We&apos;ll text you a code to confirm it.</>} />
      <TaskLayout className="mt-6" aside={<AddressesAside />}>
        <Suspense fallback={<AddressFormSkeleton />}>
          <NewAddressLoader searchParams={searchParams} />
        </Suspense>
      </TaskLayout>
    </AppPage>
  );
}

const fromWithdraw = async (searchParams: PageProps<"/app/wallet/addresses/new">["searchParams"]) => (await searchParams).from === "withdraw";

async function Back({ searchParams }: { searchParams: PageProps<"/app/wallet/addresses/new">["searchParams"] }) {
  return <BackLink fallback={(await fromWithdraw(searchParams)) ? WITHDRAW_PATH : ADDRESSES_PATH} />;
}

async function NewAddressLoader({ searchParams }: { searchParams: PageProps<"/app/wallet/addresses/new">["searchParams"] }) {
  const withdraw = await fromWithdraw(searchParams);
  return (
    <SignedIn path={withdraw ? newAddressHref("withdraw") : NEW_ADDRESS_PATH}>
      {() => <NewAddressData withdraw={withdraw} />}
    </SignedIn>
  );
}

async function NewAddressData({ withdraw }: { withdraw: boolean }) {
  const res = await getDepositOptions();
  if (!res.ok) return <ErrorState title="This form didn't load" message={res.error.message} />;
  return (
    <AddressForm
      options={res.data.options}
      doneHref={withdraw ? WITHDRAW_PATH : ADDRESSES_PATH}
      doneLabel={withdraw ? "Back to withdraw" : "See your addresses"}
    />
  );
}
