import { nav } from "@/data/site";
import { ButtonLink, Container, Eyebrow } from "@/components/ui";
import Link from "next/link";
import { SiteChrome } from "@/components/layout/SiteChrome";

export default function NotFound() {
  return (
    <SiteChrome>
      <section className="relative isolate overflow-hidden py-24 sm:py-32">
        <Container className="max-w-2xl text-center">
          <Eyebrow className="justify-center">Error 404</Eyebrow>
          <h1 className="mt-4 display text-4xl sm:text-6xl">We couldn&apos;t find that page</h1>
          <p className="mt-4 text-lg text-ink-500">It may have moved, or the listing may have closed.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/" arrow>
              Back to home
            </ButtonLink>
            <ButtonLink href="/opportunities" variant="secondary">
              Browse opportunities
            </ButtonLink>
          </div>
          <ul className="mt-12 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-pine-700 hover:text-pine-900">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </SiteChrome>
  );
}
