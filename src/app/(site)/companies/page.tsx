import type { Metadata } from "next";
import Link from "next/link";
import { faqs } from "@/data/faqs";
import { getStats } from "@/actions/public/stats";
import { payoutFeePercent } from "@/data/site";
import { RaisePreview } from "@/components/companies/RaisePreview";
import { FaqAccordion } from "@/components/shared/FaqList";
import { CtaBand } from "@/components/shared/CtaBand";
import { MoneyFlow } from "@/components/landing/MoneyFlow";
import { Icon, type IconName, ButtonLink, CheckItem, Container, Eyebrow, Index, Section, SectionHeading, RiseWords, wordCount } from "@/components/ui";

export const metadata: Metadata = {
  title: "Raise capital",
  description:
    "Unisonex pools money from verified investors and invests it in your business under one agreement. Apply to raise.",
};

const benefits: { icon: IconName; title: string; body: string }[] = [
  {
    icon: "users",
    title: "A new pool of investors",
    body: "Thousands of verified investors who could not reach you on their own, brought to you by us.",
  },
  {
    icon: "layers",
    title: "One line on your register",
    body: "Unisonex invests as a single shareholder or lender. Your cap table stays clean.",
  },
  {
    icon: "bank",
    title: "One transfer, one contact",
    body: "The money arrives in one payment when the round closes. You report to us, not to a crowd.",
  },
  {
    icon: "document",
    title: "Credibility that travels",
    body: "Our diligence report answers investors' questions before they ask, and stays useful with banks.",
  },
];

const flow = [
  { title: "Investors commit", body: "Verified investors put money into your round through escrow." },
  { title: "We invest in you", body: "At close, Unisonex invests the total in your business under one agreement." },
  { title: "You pay returns", body: "Profit share, revenue share, note repayments or dividends, on agreed dates." },
  { title: `We keep ${payoutFeePercent}% of profit`, body: "Our fee comes out of investors' profit, not out of your capital." },
  { title: "We pay investors", body: "Every payout, statement and question is handled by us." },
];

const obligations = [
  "Quarterly report: revenue, cash and progress against the use of funds",
  "Audited accounts every year",
  "Tell us promptly about material changes, new debt or disputes",
  "Payments to Unisonex in US dollars on the agreed dates",
];

const eligibility = [
  "Registered and trading in your home country for at least two years",
  "Audited accounts for the last two financial years",
  "A clear use of funds and a credible way to pay investors back",
  "Directors and major shareholders willing to complete KYC",
  "Able to receive and pay in US dollars",
  "Raising between $250,000 and $5,000,000",
];

const documents = [
  "Certificate of incorporation",
  "Articles of association or equivalent",
  "Business licence and tax registration",
  "Two years of audited financial statements",
  "Six months of bank statements",
  "Current cap table and shareholder IDs",
  "Business plan and use of funds",
];

const timeline = [
  { week: "Week 1", title: "Apply and upload", body: "Send the short application, then upload documents through a secure link." },
  { week: "Weeks 2–5", title: "Diligence", body: "Analysts and counsel review your business, meet the founders and agree terms." },
  { week: "Week 6", title: "Committee decision", body: "A written decision, with conditions if approved." },
  { week: "Weeks 7–12", title: "Live round", body: "Your business is open to our investors, with your data room." },
  { week: "Close", title: "Funds released", body: "We invest the full amount in one transfer once the target is met." },
];

const lead = "Raise growth capital from investors";
const tail = "through one partner.";

export default async function CompaniesPage() {
  // Server action → GET /stats (sample figures until API_BASE_URL is set).
  const { company: companyStats } = await getStats();

  return (
    <>
      {/* Hero */}
      <section aria-labelledby="companies-hero" className="bg-white">
        <Container className="grid grid-cols-1 gap-12 pt-12 pb-16 sm:pt-16 lg:grid-cols-12 lg:items-center lg:pt-20 lg:pb-24">
          <div className="min-w-0 lg:col-span-6">
            <Eyebrow className="animate-fade-in">For companies</Eyebrow>
            <h1
              id="companies-hero"
              aria-label={`${lead} abroad, ${tail}`}
              className="display mt-7 text-[2.9rem] text-ink-900 sm:text-6xl xl:text-[5rem]"
            >
              <span aria-hidden="true">
                <RiseWords text={lead} />{" "}
                <span className="text-green-600">
                  <RiseWords text="abroad," start={wordCount(lead)} />
                </span>{" "}
                <RiseWords text={tail} start={wordCount(lead) + 1} />
              </span>
            </h1>
            <div className="animate-fade-in [animation-delay:450ms]">
              <p className="mt-7 max-w-lg text-base leading-relaxed text-pretty text-ink-500 sm:text-lg">
                Unisonex pools money from thousands of verified investors and invests it in your business under one
                agreement. You get one shareholder, one transfer and one partner to report to.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href="/companies/apply" size="lg" arrow>
                  Apply to raise
                </ButtonLink>
                <ButtonLink href="/companies#process" variant="secondary" size="lg">
                  How raising works
                </ButtonLink>
              </div>
              <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-500">
                <span>No fee to apply</span>
                <span aria-hidden="true" className="size-1 rounded-full bg-ink-400/60" />
                <span>Decision in 3–6 weeks</span>
                <span aria-hidden="true" className="size-1 rounded-full bg-ink-400/60" />
                <Link href="/companies#eligibility" className="inline-flex min-h-6 items-center underline-offset-4 hover:text-ink-900 hover:underline">
                  Who can apply
                </Link>
              </p>
            </div>
          </div>
          <div className="min-w-0 animate-fade-in [animation-delay:300ms] lg:col-span-6">
            <RaisePreview />
          </div>
        </Container>
      </section>

      {/* Headline numbers */}
      <section aria-label="Unisonex in numbers" className="pt-4">
        <Container>
          <dl className="grid grid-cols-2 border-t border-ink-900/10 lg:grid-cols-4">
            {companyStats.map(([value, label], i) => (
              <div
                key={label}
                className={[
                  "flex flex-col-reverse gap-3 py-8 sm:py-10",
                  i % 2 === 1 ? "border-l border-ink-900/10 pl-5 sm:pl-8" : "",
                  i >= 2 ? "border-t border-ink-900/10 lg:border-t-0" : "",
                  i === 2 ? "lg:border-l lg:pl-8" : "",
                ].join(" ")}
              >
                <dt className="label-mono text-ink-500">{label}</dt>
                <dd className="display text-[2.5rem] text-ink-900 sm:text-6xl">{value}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* Why raise through Unisonex */}
      <Section aria-labelledby="why-title">
        <Container>
          <SectionHeading id="why-title" eyebrow="Why raise with us" title="Capital from many investors," accent="handled like one." />
          <ul className="mt-16 grid grid-cols-1 border-t border-ink-900/10 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b, i) => (
              <li
                key={b.title}
                className={[
                  "reveal flex flex-col border-b border-ink-900/10 py-8 sm:px-6 lg:border-b-0 lg:py-10",
                  i % 2 === 1 ? "sm:border-l" : "sm:pl-0",
                  i >= 1 ? "lg:border-l lg:pl-6" : "lg:pl-0",
                ].join(" ")}
              >
                <div className="flex items-center justify-between">
                  <Index n={i + 1} />
                  <Icon name={b.icon} className="size-5 text-ink-900" strokeWidth={1.4} />
                </div>
                <h3 className="mt-12 text-lg font-medium tracking-[-0.01em]">{b.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-500">{b.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* How the money flows (terms) */}
      <MoneyFlow
        id="terms"
        eyebrow="Terms"
        title="How the money flows,"
        accent="from investors to you and back."
        steps={flow}
        highlight={3}
        className="border-t border-ink-900/10 bg-sand-50"
        aside={
          <div className="reveal max-w-sm text-[15px] leading-relaxed text-ink-500">
            <p className="font-medium text-ink-900">What we ask of you</p>
            <ul className="mt-3 space-y-2">
              {obligations.map((o) => (
                <CheckItem key={o}>{o}</CheckItem>
              ))}
            </ul>
          </div>
        }
      />

      {/* Process */}
      <Section id="process" aria-labelledby="process-title" className="scroll-mt-16">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeading id="process-title" eyebrow="How raising works" title="From application" accent="to funds released." />
            <p className="reveal mt-6 max-w-sm text-[15px] leading-relaxed text-ink-500">
              About 6% of applicants are approved. When we say no, we tell you which stage you did not pass and why.
            </p>
          </div>
          <ol className="reveal min-w-0 border-t border-ink-900 lg:col-span-7 lg:col-start-6">
            {timeline.map((t, i) => (
              <li
                key={t.title}
                className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-ink-900/10 py-6 sm:grid-cols-[3rem_8rem_1fr]"
              >
                <Index n={i + 1} className="pt-1" />
                <p className="label-mono pt-1 text-navy-700">{t.week}</p>
                <div className="col-start-2 mt-2 sm:col-start-3 sm:mt-0">
                  <p className="font-medium text-ink-900">{t.title}</p>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-500">{t.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      {/* Eligibility */}
      <Section id="eligibility" aria-labelledby="eligibility-title" className="scroll-mt-16 border-y border-ink-900/10 bg-sand-50">
        <Container>
          <SectionHeading id="eligibility-title" eyebrow="Who can apply" title="Established businesses," accent="ready to report." />
          <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="reveal min-w-0">
              <p className="border-b border-ink-900 pb-4 text-xl font-medium tracking-[-0.015em] text-ink-900">
                You are likely a fit if
              </p>
              <ul className="mt-6 space-y-3 text-[15px] text-ink-700">
                {eligibility.map((e) => (
                  <CheckItem key={e}>{e}</CheckItem>
                ))}
              </ul>
            </div>
            <div className="reveal min-w-0">
              <div className="flex items-baseline justify-between gap-4 border-b border-ink-900 pb-4">
                <p className="text-xl font-medium tracking-[-0.015em] text-ink-900">Documents we will ask for</p>
                <span className="label-mono text-ink-500 tabular">{documents.length} items</span>
              </div>
              <ol>
                {documents.map((doc, i) => (
                  <li key={doc} className="flex items-center gap-4 border-b border-ink-900/10 py-3.5">
                    <Index n={i + 1} />
                    <span className="text-[15px] text-ink-900">{doc}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-[13px] text-ink-500">Documents not in English need a certified translation.</p>
            </div>
          </div>
        </Container>
      </Section>

      {/* FAQ */}
      <Section id="faq" aria-labelledby="faq-title" className="scroll-mt-16">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeading id="faq-title" eyebrow="Questions" title="What founders" accent="ask us first." />
          </div>
          <div className="reveal min-w-0 lg:col-span-7 lg:col-start-6">
            <FaqAccordion items={faqs.filter((f) => f.category === "Companies")} />
          </div>
        </Container>
      </Section>

      <CtaBand audience="companies" />
    </>
  );
}
