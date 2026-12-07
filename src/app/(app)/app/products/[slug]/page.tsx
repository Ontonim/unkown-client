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
import { ErrorState } from "@/components/ui";
import { ProductSkeleton } from "@/components/skeletons/ScreenSkeletons";

/** The product's name in the browser tab, history and for screen readers ("Premium tea blend · Unisonex"). */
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
