import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLegalDoc, legalDocs } from "@/data/legal";
import { PageHero } from "@/components/shared/PageHero";
import { Icon, Container, Section } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

export function generateStaticParams() {
  return legalDocs.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/legal/[slug]">): Promise<Metadata> {
  const doc = getLegalDoc((await params).slug);
  return doc ? { title: doc.title, description: doc.summary } : { title: "Not found" };
}

export default async function LegalPage({ params }: PageProps<"/legal/[slug]">) {
  const doc = getLegalDoc((await params).slug);
  if (!doc) notFound();

  return (
    <>
      <PageHero
        crumbs={[{ label: doc.title, href: `/legal/${doc.slug}` }]}
        eyebrow="Legal"
        title={doc.title}
        intro={doc.summary}
      />
      <Section className="pt-10 sm:pt-14 lg:pt-16">
        <Container className="grid grid-cols-1 gap-10 lg:grid-cols-[240px_1fr] lg:gap-16">
          <nav aria-label="Legal documents" className="lg:sticky lg:top-28 lg:self-start">
            <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-col lg:gap-1">
              {legalDocs.map((d) => (
                <li key={d.slug} className="shrink-0">
                  <Link
                    href={`/legal/${d.slug}`}
                    aria-current={d.slug === doc.slug ? "page" : undefined}
                    className={cn(
                      "block rounded-xl px-4 py-2.5 text-sm font-medium transition-colors",
                      d.slug === doc.slug ? "bg-navy-900 text-white" : "text-ink-700 hover:bg-sand-100",
                    )}
                  >
                    {d.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <article className="min-w-0 max-w-3xl">
            {doc.draft && (
              <p className="mb-8 flex gap-3 rounded-xl border border-caution-700/20 bg-caution-50 px-4 py-3 text-sm text-ink-700">
                <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-caution-700" />
                Draft outline. The full text is being prepared with our legal counsel.
              </p>
            )}
            <ol className="space-y-10">
              {doc.sections.map((s, i) => (
                <li key={s.heading}>
                  <h2 className="text-xl font-semibold">
                    <span className="mr-2 text-green-700 tabular">{i + 1}.</span>
                    {s.heading}
                  </h2>
                  {s.body.map((p) => (
                    <p key={p} className="mt-3 leading-relaxed text-ink-700">
                      {p}
                    </p>
                  ))}
                </li>
              ))}
            </ol>
          </article>
        </Container>
      </Section>
    </>
  );
}
