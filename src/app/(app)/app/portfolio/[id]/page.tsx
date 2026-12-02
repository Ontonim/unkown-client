import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getInvestment, getInvestmentEvents } from "@/lib/api/portfolio-data";
import { isInvestmentId } from "@/lib/portfolio/portfolio";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { InvestmentView } from "@/components/portfolio/InvestmentView";
import { ErrorState, Skeleton } from "@/components/ui";

/** "Premium tea blend · Portfolio" rather than a generic "Investment". */
export async function generateMetadata({ params }: PageProps<"/app/portfolio/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!isInvestmentId(id)) return { title: "Investment · Portfolio" };
  const res = await getInvestment(id);
  return { title: res.ok ? `${res.data.product.name} · Portfolio` : "Investment · Portfolio" };
}

export default function InvestmentPage({ params }: PageProps<"/app/portfolio/[id]">) {
  return (
    <AppPage>
      <BackLink fallback="/app/portfolio" label="Portfolio" />
      <div className="mt-3">
        <Suspense fallback={<InvestmentSkeleton />}>
          <InvestmentLoader params={params} />
        </Suspense>
      </div>
    </AppPage>
  );
}

async function InvestmentLoader({ params }: { params: PageProps<"/app/portfolio/[id]">["params"] }) {
  const { id } = await params;
  if (!isInvestmentId(id)) notFound();
  return <SignedIn path={`/app/portfolio/${id}`}>{() => <InvestmentData id={id} />}</SignedIn>;
}

async function InvestmentData({ id }: { id: string }) {
  const [investment, events] = await Promise.all([getInvestment(id), getInvestmentEvents(id)]);
  if (!investment.ok) {
    if (investment.status === 404) notFound();
    return <ErrorState title="This investment didn't load" message={investment.error.message} />;
  }
  // The timeline is extra: if only it fails, the rest of the page still shows.
  return <InvestmentView initial={investment.data} events={events.ok ? events.data : null} />;
}

function InvestmentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-44 w-full rounded-2xl" />
      <div className="space-y-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
