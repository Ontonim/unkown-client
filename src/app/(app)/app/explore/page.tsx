import type { Metadata } from "next";
import { Suspense } from "react";
import { getProducts } from "@/lib/api/browse-data";
import { parseProductQuery, toSearch } from "@/lib/browse/query";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ExploreView } from "@/components/explore/ExploreView";
import { ErrorState, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Explore" };

export default function ExplorePage({ searchParams }: PageProps<"/app/explore">) {
  return (
    <AppPage>
      <AppPageTitle>Explore</AppPageTitle>
      <div className="lg:mt-6">
        <Suspense fallback={<ExploreSkeleton />}>
          <ExploreLoader searchParams={searchParams} />
        </Suspense>
      </div>
    </AppPage>
  );
}

async function ExploreLoader({ searchParams }: { searchParams: PageProps<"/app/explore">["searchParams"] }) {
  const query = parseProductQuery(await searchParams);
  return (
    <SignedIn path={`/app/explore${toSearch(query)}`}>
      {() => <ExploreData query={query} />}
    </SignedIn>
  );
}

async function ExploreData({ query }: { query: ReturnType<typeof parseProductQuery> }) {
  const res = await getProducts(query);
  if (!res.ok) return <ErrorState title="Products didn't load" message={res.error.message} />;
  // A new search or filter is a new list: the key resets "Load more" and the filter sheet.
  return <ExploreView key={toSearch(query)} initial={res.data} query={query} />;
}

function ExploreSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-12 w-full" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10 w-24 rounded-full" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-80 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
