import type { Metadata } from "next";
import { redirect, RedirectType } from "next/navigation";
import { Suspense } from "react";
import { getProducts } from "@/lib/api/browse-data";
import { countryFromSearch, parseProductQuery, toSearch } from "@/lib/browse/query";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ExploreView } from "@/components/explore/ExploreView";
import { ErrorState } from "@/components/ui";
import { ExploreSkeleton } from "@/components/skeletons/ScreenSkeletons";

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

  // Nothing matched: read the whole catalogue once, to turn a country typed
  // into the search box into the country filter, or else offer its categories.
  let suggestions = res.data.facets.categories;
  if (res.data.data.length === 0) {
    const all = await getProducts({ sort: query.sort });
    if (all.ok) {
      const country = query.q && countryFromSearch(query.q, all.data.facets.countries.map((c) => c.code));
      if (country) redirect(`/app/explore${toSearch({ ...query, q: undefined, country })}`, RedirectType.replace);
      suggestions = all.data.facets.categories;
    }
  }

  // A new search or filter is a new list: the key resets "Load more".
  return <ExploreView key={toSearch(query)} initial={res.data} query={query} suggestions={suggestions} />;
}
