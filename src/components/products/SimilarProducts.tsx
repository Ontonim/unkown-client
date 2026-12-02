import { getProducts } from "@/lib/api/browse-data";
import { categoryLabel } from "@/lib/browse/format";
import { toSearch } from "@/lib/browse/query";
import { HomeSection } from "@/components/home/HomeSection";
import { ProductRow } from "@/components/home/ProductRail";

/**
 * Below a product: others in the same category, so the investor can compare
 * instead of hitting a dead end. Falls back to what is closing soon when the
 * category has nothing else. Hidden if both are empty or fail.
 */
export async function SimilarProducts({ slug, category }: { slug: string; category: string }) {
  const sameCategory = await getProducts({ category });
  let products = sameCategory.ok ? sameCategory.data.data.filter((p) => p.slug !== slug) : [];
  let fromCategory = true;

  if (products.length === 0) {
    const closing = await getProducts({ sort: "ending_soon" });
    products = closing.ok ? closing.data.data.filter((p) => p.slug !== slug) : [];
    fromCategory = false;
  }
  if (products.length === 0) return null;

  return (
    <div className="mt-12 border-t border-sand-200 pt-8">
      <HomeSection
        id="similar-title"
        title={fromCategory ? `More in ${categoryLabel(category)}` : "You might also like"}
        subtitle={fromCategory ? "Compare before you invest." : "Other products closing soon."}
        href={`/app/explore${toSearch(fromCategory ? { category } : { sort: "ending_soon" })}`}
      >
        <ProductRow products={products.slice(0, 6)} />
      </HomeSection>
    </div>
  );
}
