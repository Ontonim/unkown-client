import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProduct } from "@/lib/api/browse-data";
import { getWalletSummary } from "@/lib/api/investor-data";
import { closedReason } from "@/lib/browse/format";
import { isSlug } from "@/lib/browse/query";
import { firstPlan, investPath } from "@/lib/invest/invest";
import { identityPathFor } from "@/lib/account/account";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import type { KycStatus } from "@/types/auth";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { TaskLayout } from "@/components/app-shell/PageLayout";
import { InvestAside } from "@/components/invest/InvestAside";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { InvestFlow } from "@/components/invest/InvestFlow";
import { RoundInvestFlow } from "@/components/invest/RoundInvestFlow";
import { ButtonLink, EmptyState, ErrorState } from "@/components/ui";
import { InvestSkeleton } from "@/components/skeletons/ScreenSkeletons";

/** "Invest in Premium tea blend". */
export async function generateMetadata({ params }: PageProps<"/app/products/[slug]/invest">): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return { title: "Invest" };
  const res = await getProduct(slug);
  return { title: res.ok ? `Invest in ${res.data.name}` : "Invest" };
}

/**
 * Invest (flows F4, F5 and F7 in docs/investor-app-plan.md). A page rather
 * than a sheet, like Deposit and Withdraw: it is several steps with its own
 * button bar, and a page keeps Back and links from Deposit working.
 */
export default function InvestPage({ params }: PageProps<"/app/products/[slug]/invest">) {
  return (
    <AppPage>
      {/* group/invest: on the review the flow's own "Change plan or amount" is the way back, so the page's Back hides. */}
      <div className="group/invest">
        <Suspense fallback={<InvestSkeleton />}>
          <InvestLoader params={params} />
        </Suspense>
      </div>
    </AppPage>
  );
}

async function InvestLoader({ params }: { params: PageProps<"/app/products/[slug]/invest">["params"] }) {
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  return <SignedIn path={investPath(slug)}>{(user) => <InvestData slug={slug} kycStatus={user.kycStatus} />}</SignedIn>;
}

function Header({ slug, title, subtitle }: { slug: string; title: string; subtitle?: string }) {
  return (
    <>
      <div className="group-has-[[data-step=review]]/invest:hidden">
        <BackLink fallback={`/app/products/${encodeURIComponent(slug)}`} />
      </div>
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-900">{title}</h1>
      {subtitle && <p className="mt-1.5 text-[15px] text-ink-500">{subtitle}</p>}
    </>
  );
}

async function InvestData({ slug, kycStatus }: { slug: string; kycStatus: KycStatus }) {
  // Flows F4 and F5 start with the identity check.
  if (kycStatus !== "approved") {
    return (
      <>
        <Header slug={slug} title="Invest" />
        <TaskLayout className="mt-6">
        <EmptyState
          icon="fingerprint"
          title={kycStatus === "pending" ? "We're checking your identity" : "Finish your identity check first"}
          action={
            <ButtonLink href={kycStatus === "pending" ? IDENTITY_PATH : identityPathFor(slug)}>{kycStatus === "pending" ? "See your identity check" : "Start identity check"}</ButtonLink>
          }
        >
          {kycStatus === "pending"
            ? "You can invest as soon as we've checked your details. We'll let you know."
            : "The law asks us to know who our investors are. It takes about 3 minutes."}
        </EmptyState>
        </TaskLayout>
      </>
    );
  }

  const [product, summary] = await Promise.all([getProduct(slug), getWalletSummary()]);
  if (!product.ok) {
    if (product.status === 404) notFound();
    return (
      <>
        <Header slug={slug} title="Invest" />
        <TaskLayout className="mt-6">
          <ErrorState title="This product didn't load" message={product.error.message} />
        </TaskLayout>
      </>
    );
  }

  const p = product.data;
  const header = <Header slug={slug} title={`Invest in ${p.name}`} />;
  const reason = closedReason(p);
  if (reason || !firstPlan(p.plans)) {
    return (
      <>
        {header}
        <TaskLayout className="mt-6" aside={<InvestAside product={p} />}>
          <EmptyState
            icon="clock"
            title={reason ?? "No plans are open for this product yet"}
            action={<ButtonLink href="/app/explore">Find another product</ButtonLink>}
          />
        </TaskLayout>
      </>
    );
  }
  if (!summary.ok) {
    return (
      <>
        {header}
        <TaskLayout className="mt-6" aside={<InvestAside product={p} />}>
          <ErrorState title="Your wallet didn't load" message={summary.error.message} />
        </TaskLayout>
      </>
    );
  }

  return (
    <>
      {header}
      <TaskLayout className="mt-6" aside={<InvestAside product={p} />}>
        {p.funding ? <RoundInvestFlow product={p} round={p.funding} summary={summary.data} /> : <InvestFlow product={p} summary={summary.data} />}
      </TaskLayout>
    </>
  );
}
