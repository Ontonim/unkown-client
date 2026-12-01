import type { Metadata } from "next";
import { Suspense } from "react";
import { getStatements } from "@/lib/api/account-data";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { StatementList } from "@/components/account/StatementList";
import { ErrorState, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Statements · Account" };

export default function StatementsPage() {
  return (
    <AppPage>
      <BackLink fallback="/app/account" label="Account" />
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-900">Statements</h1>
      <p className="mt-1 max-w-xl text-sm text-ink-500">Every investment, payout and fee for the month or the year, as a PDF.</p>
      <div className="mt-6 max-w-xl">
        <Suspense fallback={<Skeleton className="h-40 w-full rounded-2xl" />}>
          <SignedIn path="/app/account/statements">{() => <StatementsData />}</SignedIn>
        </Suspense>
      </div>
    </AppPage>
  );
}

async function StatementsData() {
  const res = await getStatements();
  if (!res.ok) return <ErrorState title="Your statements didn't load" message={res.error.message} className="rounded-2xl border border-sand-200" />;
  return <StatementList statements={res.data} />;
}
