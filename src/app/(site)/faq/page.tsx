import type { Metadata } from "next";
import { faqCategories, faqs } from "@/data/faqs";
import { brand } from "@/data/site";
import { FaqExplorer } from "@/components/shared/FaqList";
import { JsonLd } from "@/components/shared/JsonLd";
import { PageHero } from "@/components/shared/PageHero";
import { Icon, ButtonLink, Container, Section } from "@/components/ui";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers about investing, fees, safety and listing a company on Unisonex.",
};

export default function FaqPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />

      <PageHero
        crumbs={[{ label: "FAQ", href: "/faq" }]}
        eyebrow="Questions"
        title="Straight answers"
        accent="before you commit."
        intro="Search or browse by topic. If something isn't covered, our investor relations team replies within one business day."
      />

      <Section aria-label="Frequently asked questions" className="pt-10 sm:pt-14 lg:pt-16">
        <Container className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_320px] lg:gap-12">
          <FaqExplorer items={faqs} categories={faqCategories} />

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="bg-navy-band rounded-3xl p-7 text-navy-100 shadow-lift">
              <Icon name="mail" className="size-7 text-green-400" />
              <h2 className="mt-5 text-xl font-semibold text-white">Still have a question?</h2>
              <p className="mt-2 text-sm leading-relaxed">Talk to our investor relations team. {brand.hours}.</p>
              <ul className="mt-6 space-y-3 text-sm">
                <li>
                  <a href={`mailto:${brand.email}`} className="flex min-h-6 items-center gap-2.5 text-white hover:text-green-200">
                    <Icon name="mail" className="size-4 text-green-400" />
                    {brand.email}
                  </a>
                </li>
                <li className="flex items-center gap-2.5 text-white">
                  <Icon name="phone" className="size-4 text-green-400" />
                  {brand.phone}
                </li>
              </ul>
              <ButtonLink href="/register" variant="accent" arrow className="mt-8 w-full">
                Create an account
              </ButtonLink>
            </div>
          </aside>
        </Container>
      </Section>
    </>
  );
}
