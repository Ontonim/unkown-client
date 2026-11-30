import type { Metadata } from "next";
import { Suspense } from "react";
import { getWatchlist } from "@/lib/api/browse-data";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ProductGrid } from "@/components/products/ProductCard";
import { ButtonLink, EmptyState, ErrorState, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Watchlist" };

export default function WatchlistPage() {
  return (
    <AppPage>
      <AppPageTitle>Watchlist</AppPageTitle>
      <div className="lg:mt-6">
        <Suspense fallback={<Skeleton className="h-80 w-full rounded-2xl" />}>
          <SignedIn path="/app/watchlist">{() => <WatchlistData />}</SignedIn>
        </Suspense>
      </div>
    </AppPage>
  );
}

/** Saved products (endpoint 32a, docs/backend-docs/04-browse.md). The first page is enough for now; most people save a handful. */
async function WatchlistData() {
  const res = await getWatchlist();
  if (!res.ok) return <ErrorState title="Your watchlist didn't load" message={res.error.message} />;
  if (res.data.data.length === 0) {
    return (
      <EmptyState
        icon="bookmark"
        title="Save products to watch them here"
        action={
          <ButtonLink href="/app/explore" variant="secondary">
            Explore products
          </ButtonLink>
        }
      >
        Tap the bookmark on any product. We&apos;ll remind you before it closes.
      </EmptyState>
    );
  }
  return <ProductGrid products={res.data.data} />;
}
