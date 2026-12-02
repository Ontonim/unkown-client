import { connection } from "next/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCompany } from "@/lib/api/browse-data";
import { isSlug } from "@/lib/browse/query";
import { AppPage } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { CompanyView } from "@/components/companies/CompanyView";
import { ErrorState } from "@/components/ui";
import { CompanySkeleton } from "@/components/skeletons/ScreenSkeletons";

/** The company's name in the browser tab and history. */
export async function generateMetadata({ params }: PageProps<"/app/companies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return { title: "Company" };
  const res = await getCompany(slug);
  return { title: res.ok ? res.data.name : "Company" };
}

export default function CompanyPage({ params }: PageProps<"/app/companies/[slug]">) {
  return (
    <AppPage>
      <Suspense fallback={<CompanySkeleton />}>
        <CompanyLoader params={params} />
      </Suspense>
    </AppPage>
  );
}

async function CompanyLoader({ params }: { params: PageProps<"/app/companies/[slug]">["params"] }) {
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  return (
    <SignedIn path={`/app/companies/${slug}`}>
      {() => <CompanyData slug={slug} />}
    </SignedIn>
  );
}

async function CompanyData({ slug }: { slug: string }) {
  const res = await getCompany(slug);
  if (!res.ok) {
    if (res.status === 404) notFound();
    return <ErrorState title="This company didn't load" message={res.error.message} />;
  }
  // Closed-round dates read the clock (the year shows only when it isn't this one): render per request.
  await connection();
  return <CompanyView company={res.data} />;
}
