import type { Metadata } from "next";
import { Suspense } from "react";
import { getStatements } from "@/lib/api/account-data";
import { AppPage } from "@/components/app-shell/AppShell";
import { AccountNav, PageHeader, TaskLayout } from "@/components/app-shell/PageLayout";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { StatementList } from "@/components/account/StatementList";
import { ErrorState, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Statements · Account" };

export default function StatementsPage() {
  return (
    <AppPage>
      <PageHeader
        back={{ href: "/app/account", label: "Account" }}
        title="Statements"
        intro="Every investment, payout and fee for the month or the year, as a PDF."
      />
      <TaskLayout className="mt-6" aside={<AccountNav current="/app/account/statements" />}>
        <Suspense fallback={<Skeleton className="h-40 w-full rounded-2xl" />}>
          <SignedIn path="/app/account/statements">{() => <StatementsData />}</SignedIn>
        </Suspense>
      </TaskLayout>
    </AppPage>
  );
}

async function StatementsData() {
  const res = await getStatements();
  if (!res.ok) return <ErrorState title="Your statements didn't load" message={res.error.message} className="rounded-2xl border border-sand-200" />;
  return <StatementList statements={res.data} />;
}
