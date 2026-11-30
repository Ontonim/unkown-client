import type { Metadata } from "next";
import { Suspense } from "react";
import { getDepositOptions } from "@/lib/api/wallet-data";
import { ADDRESSES_PATH, NEW_ADDRESS_PATH, WITHDRAW_PATH, newAddressHref } from "@/lib/wallet/withdraw";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ErrorState, Skeleton } from "@/components/ui";
import { AddressForm } from "@/components/wallet/AddressForm";

export const metadata: Metadata = { title: "Add a withdrawal address · Wallet" };

export default function NewAddressPage({ searchParams }: PageProps<"/app/wallet/addresses/new">) {
  return (
    <AppPage>
      <div className="mx-auto max-w-xl">
        <Suspense fallback={<BackLink fallback={ADDRESSES_PATH} />}>
          <Back searchParams={searchParams} />
        </Suspense>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-900">Add a withdrawal address</h1>
        <p className="mt-1.5 text-[15px] text-ink-500">The wallet we send your money to. We&apos;ll text you a code to confirm it.</p>
        <div className="mt-6">
          <Suspense fallback={<FormSkeleton />}>
            <NewAddressLoader searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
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

function FormSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-11 w-48 rounded-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}
