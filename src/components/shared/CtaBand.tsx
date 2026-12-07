import Link from "next/link";
import { Icon, Container, Eyebrow } from "@/components/ui";

type Audience = "investors" | "companies";

const variants: Record<
  Audience,
  {
    title: string;
    body: string;
    ticks: string[];
    paths: { label: string; title: string; body: string; href: string }[];
  }
> = {
  investors: {
    title: "Start investing abroad.",
    body: "One verified account. We invest your money in vetted businesses and send you the profit, minus our fee.",
    ticks: ["Free to join", "No commitment", "Verified in about 10 minutes"],
    paths: [
      {
        label: "New here",
        title: "Open an investor account",
        body: "Verify your identity in minutes and get access to every data room.",
        href: "/register",
      },
      {
        label: "Just looking",
        title: "Browse open opportunities",
        body: "See the businesses we are investing in now, with risk ratings.",
        href: "/opportunities",
      },
    ],
  },
  companies: {
    title: "Ready to raise?",
    body: "Send a short application. If you are a fit, an analyst takes you through the review.",
    ticks: ["No fee to apply", "Confidential review", "Decision in 3–6 weeks"],
    paths: [
      {
        label: "Apply",
        title: "Apply to raise",
        body: "Ten minutes now; documents later through a secure link.",
        href: "/companies/apply",
      },
      {
        label: "Check first",
        title: "See who can apply",
        body: "Eligibility and the documents we will ask for.",
        href: "/companies#eligibility",
      },
    ],
  },
};

export function CtaBand({
  audience = "investors",
  title,
  body,
}: {
  audience?: Audience;
  title?: string;
  body?: string;
}) {
  const v = variants[audience];

  return (
    <section aria-labelledby="cta-title" className="bg-navy-900 text-navy-100">
      <Container className="grid grid-cols-1 gap-14 py-20 sm:py-28 lg:grid-cols-12 lg:gap-12">
        <div className="reveal lg:col-span-6">
          <Eyebrow tone="light">Get started</Eyebrow>
          <h2 id="cta-title" className="display mt-6 text-[2.4rem] text-white sm:text-6xl">
            {title ?? v.title}
          </h2>
          <p className="mt-6 max-w-md text-base leading-relaxed text-navy-200 sm:text-lg">{body ?? v.body}</p>
          <ul className="label-mono mt-10 flex flex-wrap gap-x-6 gap-y-3 text-navy-200">
            {v.ticks.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Icon name="check" className="size-3.5 text-green-400" strokeWidth={2.2} />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <ul className="reveal self-end border-t border-white/15 lg:col-span-5 lg:col-start-8">
          {v.paths.map((p) => (
            <li key={p.href} className="border-b border-white/15">
              <Link href={p.href} className="group flex items-start justify-between gap-6 py-7">
                <span>
                  <span className="label-mono text-green-400">{p.label}</span>
                  <span className="mt-2 block text-xl font-medium tracking-[-0.015em] text-white sm:text-2xl">
                    {p.title}
                  </span>
                  <span className="mt-2 block text-sm leading-relaxed text-navy-200">{p.body}</span>
                </span>
                <span className="mt-6 flex size-10 shrink-0 items-center justify-center rounded-full border border-white/20 text-white transition-colors duration-300 group-hover:border-green-400 group-hover:bg-green-400 group-hover:text-navy-950">
                  <Icon name="arrowRight" className="size-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
