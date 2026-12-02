import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProduct, getUnitValue } from "@/lib/api/browse-data";
import { isProductTab, type ProductTabId } from "@/lib/browse/format";
import { isSlug } from "@/lib/browse/query";
import { AppPage } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ProductView } from "@/components/products/ProductView";
import { SimilarProducts } from "@/components/products/SimilarProducts";
import { ErrorState, Skeleton } from "@/components/ui";

/** The product's name in the browser tab, history and for screen readers ("Premium tea blend · Vestora"). */
export async function generateMetadata({ params }: PageProps<"/app/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return { title: "Product" };
  const res = await getProduct(slug);
  return { title: res.ok ? res.data.name : "Product" };
}

export default function ProductPage({ params, searchParams }: PageProps<"/app/products/[slug]">) {
  return (
    <AppPage>
      <Suspense fallback={<ProductSkeleton />}>
        <ProductLoader params={params} searchParams={searchParams} />
      </Suspense>
    </AppPage>
  );
}

async function ProductLoader({
  params,
  searchParams,
}: {
  params: PageProps<"/app/products/[slug]">["params"];
  searchParams: PageProps<"/app/products/[slug]">["searchParams"];
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!isSlug(slug)) notFound();
  const raw = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const tab = isProductTab(raw) ? raw : undefined;
  return (
    <SignedIn path={`/app/products/${slug}${tab ? `?tab=${tab}` : ""}`}>
      {(user) => <ProductData slug={slug} kycStatus={user.kycStatus} tab={tab} />}
    </SignedIn>
  );
}

async function ProductData({ slug, kycStatus, tab }: { slug: string; kycStatus: "not_started" | "pending" | "approved" | "rejected"; tab?: ProductTabId }) {
  const [product, unitValue] = await Promise.all([getProduct(slug), getUnitValue(slug, "1M")]);
  if (!product.ok) {
    if (product.status === 404) notFound();
    return <ErrorState title="This product didn't load" message={product.error.message} />;
  }
  return (
    <>
      <ProductView product={product.data} unitValue={unitValue.ok ? unitValue.data : null} kycStatus={kycStatus} initialTab={tab} />
      <Suspense fallback={null}>
        <SimilarProducts slug={slug} category={product.data.category} />
      </Suspense>
    </>
  );
}

function ProductSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-11 w-20" />
      <div className="flex gap-4">
        <Skeleton className="size-20 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}
