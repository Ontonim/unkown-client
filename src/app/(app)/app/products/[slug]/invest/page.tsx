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
import { SignedIn } from "@/components/app-shell/SignedIn";
import { InvestFlow } from "@/components/invest/InvestFlow";
import { ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";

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
      <div className="mx-auto max-w-xl">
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
      <BackLink fallback={`/app/products/${encodeURIComponent(slug)}`} />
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
      </>
    );
  }

  const [product, summary] = await Promise.all([getProduct(slug), getWalletSummary()]);
  if (!product.ok) {
    if (product.status === 404) notFound();
    return (
      <>
        <Header slug={slug} title="Invest" />
        <ErrorState title="This product didn't load" message={product.error.message} />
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
        <EmptyState
          icon="clock"
          title={reason ?? "No plans are open for this product yet"}
          action={<ButtonLink href="/app/explore">Find another product</ButtonLink>}
        />
      </>
    );
  }
  if (!summary.ok) {
    return (
      <>
        {header}
        <ErrorState title="Your wallet didn't load" message={summary.error.message} />
      </>
    );
  }

  return (
    <>
      {header}
      <div className="mt-6">
        <InvestFlow product={p} summary={summary.data} />
      </div>
    </>
  );
}

function InvestSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-11 w-20" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-40 w-full rounded-2xl" />
    </div>
  );
}
