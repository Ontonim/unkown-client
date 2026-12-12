import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getInvestment, getInvestmentEvents, getInvestmentProgress } from "@/lib/api/portfolio-data";
import { isInvestmentId } from "@/lib/portfolio/portfolio";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { InvestmentView } from "@/components/portfolio/InvestmentView";
import { ErrorState } from "@/components/ui";
import { InvestmentSkeleton } from "@/components/skeletons/ScreenSkeletons";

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
  const [investment, events, progress] = await Promise.all([getInvestment(id), getInvestmentEvents(id), getInvestmentProgress(id)]);
  if (!investment.ok) {
    if (investment.status === 404) notFound();
    return <ErrorState title="This investment didn't load" message={investment.error.message} />;
  }
  // The timeline is extra: if only it fails, the rest of the page still shows.
  return <InvestmentView initial={investment.data} events={events.ok ? events.data : null} progress={progress.ok ? progress.data : null} />;
}
