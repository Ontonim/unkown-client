import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCompany } from "@/lib/api/browse-data";
import { isSlug } from "@/lib/browse/query";
import { AppPage } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { CompanyView } from "@/components/companies/CompanyView";
import { ErrorState, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Company" };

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
  return <CompanyView company={res.data} />;
}

function CompanySkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-11 w-20" />
      <div className="flex gap-4">
        <Skeleton className="size-16 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
      <Skeleton className="h-40 w-full rounded-2xl" />
    </div>
  );
}
