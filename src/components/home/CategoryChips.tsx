import Link from "next/link";
import { getProducts } from "@/lib/api/browse-data";
import { toSearch } from "@/lib/browse/query";
import { HomeSection } from "./HomeSection";

/**
 * Browse by category, from the product list's facets, with how many products
 * each has. Each chip opens Explore filtered to it. Hidden if there are none.
 */
export async function CategoryChips() {
  const res = await getProducts({});
  const categories = res.ok ? res.data.facets.categories.filter((c) => c.count > 0) : [];
  if (categories.length === 0) return null;

  return (
    <HomeSection id="categories-title" title="Browse by category" href="/app/explore" linkLabel="Search all">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
        {categories.map((c) => (
          <li key={c.id} className="shrink-0">
            <Link
              href={`/app/explore${toSearch({ category: c.id })}`}
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-sand-200 bg-white px-4 text-sm font-medium text-ink-900 transition-colors hover:border-pine-300 hover:bg-pine-50"
            >
              {c.label}
              <span className="tabular text-ink-400">{c.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
