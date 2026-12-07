import Link from "next/link";
import type { ReactNode } from "react";
import { siteUrl } from "@/data/site";
import { Container, Eyebrow, RiseWords, wordCount } from "@/components/ui";
import { JsonLd } from "@/components/shared/JsonLd";

export type Crumb = { label: string; href: string };

/** Standard header for inner pages: breadcrumb, eyebrow, title, intro, optional aside. */
export function PageHero({
  crumbs,
  eyebrow,
  title,
  accent,
  intro,
  children,
  aside,
}: {
  crumbs: Crumb[];
  eyebrow: string;
  title: ReactNode;
  accent?: ReactNode;
  intro: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  const trail = [{ label: "Home", href: "/" }, ...crumbs];

  return (
    <section className="relative bg-navy-950 pt-8 pb-16 text-navy-100 sm:pt-12 sm:pb-24">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: trail.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.label,
            item: new URL(c.href, siteUrl).toString(),
          })),
        }}
      />

      <Container>
        <nav aria-label="Breadcrumb">
          <ol className="label-mono flex flex-wrap items-center gap-2 text-navy-300">
            {trail.map((c, i) => {
              const last = i === trail.length - 1;
              return (
                <li key={c.href} className="flex items-center gap-2">
                  {last ? (
                    <span aria-current="page" className="text-white">
                      {c.label}
                    </span>
                  ) : (
                    <>
                      <Link href={c.href} className="inline-flex min-h-6 items-center transition-colors hover:text-white">
                        {c.label}
                      </Link>
                      <span aria-hidden="true">/</span>
                    </>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <div
          className={
            aside
              ? "mt-14 grid grid-cols-1 items-end gap-12 sm:mt-20 lg:grid-cols-[1.4fr_1fr] lg:gap-20"
              : "mt-14 sm:mt-20"
          }
        >
          <div className="min-w-0 max-w-4xl">
            <Eyebrow tone="light" className="animate-fade-in">
              {eyebrow}
            </Eyebrow>
            <h1 className="display mt-6 text-[2.75rem] text-white sm:text-6xl lg:text-[5.25rem]">
              {typeof title === "string" ? <RiseWords text={title} /> : title}
              {accent && (
                <>
                  {" "}
                  <span className="text-green-400">
                    {typeof accent === "string" && typeof title === "string" ? (
                      <RiseWords text={accent} start={wordCount(title)} />
                    ) : (
                      accent
                    )}
                  </span>
                </>
              )}
            </h1>
            <p className="mt-8 max-w-2xl animate-fade-in text-base leading-relaxed text-pretty text-navy-200 [animation-delay:350ms] sm:text-lg">
              {intro}
            </p>
            {children && <div className="mt-10 animate-fade-in [animation-delay:450ms]">{children}</div>}
          </div>
          {aside && <div className="min-w-0 animate-fade-in [animation-delay:400ms]">{aside}</div>}
        </div>
      </Container>
    </section>
  );
}
