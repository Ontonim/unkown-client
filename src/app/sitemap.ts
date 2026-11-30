import type { MetadataRoute } from "next";
import { getOpportunities } from "@/actions/public/opportunities";
import { legalDocs } from "@/data/legal";
import { nav, siteUrl } from "@/data/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { deals } = await getOpportunities();
  const url = (path: string) => new URL(path, siteUrl).toString();
  return [
    { url: url("/"), priority: 1 },
    ...nav.map((n) => ({ url: url(n.href), priority: 0.8 })),
    { url: url("/register"), priority: 0.7 },
    { url: url("/companies"), priority: 0.8 },
    { url: url("/companies/apply"), priority: 0.7 },
    ...deals.map((d) => ({ url: url(`/opportunities/${d.slug}`), priority: 0.6 })),
    ...legalDocs.map((d) => ({ url: url(`/legal/${d.slug}`), priority: 0.3 })),
  ];
}
