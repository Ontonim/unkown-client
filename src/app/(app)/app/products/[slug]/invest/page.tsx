import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { ComingNext } from "@/components/app-shell/ComingNext";

export const metadata: Metadata = { title: "Invest" };

/** Step 5 of docs/investor-app-plan.md builds the invest flow here. */
export default function InvestPage({ params }: PageProps<"/app/products/[slug]/invest">) {
  return (
    <AppPage>
      <Suspense fallback={null}>
        <Back params={params} />
      </Suspense>
      <ComingNext icon="coins" title="Investing opens soon">
        Choosing a plan, the estimate and investing from your wallet are the next part we are building.
      </ComingNext>
    </AppPage>
  );
}

async function Back({ params }: { params: PageProps<"/app/products/[slug]/invest">["params"] }) {
  const { slug } = await params;
  return <BackLink fallback={`/app/products/${encodeURIComponent(slug)}`} />;
}
