import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTransaction } from "@/lib/api/wallet-data";
import { transactionLabel } from "@/lib/wallet/format";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ErrorState, Skeleton } from "@/components/ui";
import { TransactionDetail } from "@/components/wallet/TransactionDetail";

/** "Withdrawal · Wallet", "Payout · Wallet": the kind of movement, not a generic "Transaction". */
export async function generateMetadata({ params }: PageProps<"/app/wallet/history/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!ID.test(id)) return { title: "Transaction · Wallet" };
  const res = await getTransaction(id);
  return { title: res.ok ? `${transactionLabel(res.data.type)} · Wallet` : "Transaction · Wallet" };
}

const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** One transaction on its own page: where "Withdrawal sent" and "Deposit received" notifications lead. */
export default function TransactionPage({ params }: PageProps<"/app/wallet/history/[id]">) {
  return (
    <AppPage>
      <div className="mx-auto max-w-xl">
        <BackLink fallback="/app/wallet/history" label="History" />
        <h1 className="sr-only">Transaction</h1>
        <div className="mt-4">
          <Suspense fallback={<TransactionSkeleton />}>
            <TransactionLoader params={params} />
          </Suspense>
        </div>
      </div>
    </AppPage>
  );
}

async function TransactionLoader({ params }: { params: PageProps<"/app/wallet/history/[id]">["params"] }) {
  const { id } = await params;
  if (!ID.test(id)) notFound();
  return <SignedIn path={`/app/wallet/history/${id}`}>{() => <TransactionData id={id} />}</SignedIn>;
}

async function TransactionData({ id }: { id: string }) {
  const res = await getTransaction(id);
  if (!res.ok) {
    if (res.status === 404) notFound();
    return <ErrorState title="This transaction didn't load" message={res.error.message} />;
  }
  return <TransactionDetail tx={res.data} />;
}

function TransactionSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-6 w-24 rounded-full" />
      <Skeleton className="mt-4 h-48 w-full" />
    </div>
  );
}
