import type { Metadata } from "next";
import { brand } from "@/data/site";
import { EscrowFlow } from "@/components/security/EscrowFlow";
import { CtaBand } from "@/components/shared/CtaBand";
import { PageHero } from "@/components/shared/PageHero";
import { Icon, type IconName, Card, CheckItem, Container, IconTile, Section, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "Security",
  description: "Segregated escrow, KYC on everyone, encryption and a continuity plan: how Unisonex protects investors.",
};

const pillars: { icon: IconName; title: string; body: string }[] = [
  { icon: "vault", title: "Segregated escrow", body: "Investor money is held by [Custodian] in wallets separate from ours and is never used to run the platform." },
  { icon: "fingerprint", title: "KYC & AML on everyone", body: "Every investor and every company owner is identity-checked and screened against sanctions lists." },
  { icon: "lock", title: "Bank-grade encryption", body: "TLS 1.3 in transit and AES-256 at rest. Every account's phone number is confirmed by code when it is opened." },
  { icon: "document", title: "Verified data rooms", body: "Documents are checked at source and watermarked per viewer. Nothing goes live on a founder's word alone." },
  { icon: "audit", title: "Independent audit", body: "Our accounts and client-money controls are audited every year by an external firm." },
  { icon: "shield", title: "Continuity plan", body: "If we ever stopped trading, a nominated administrator would continue paying investors what they are owed." },
];

const accountSecurity = [
  "Phone number confirmed by a one-time code when you open an account",
  "Withdrawals only to wallet addresses you have saved and confirmed by SMS code",
  "New-device and new-payee alerts by email and SMS",
  "Automatic sign-out after inactivity",
  "Staff access to client data is logged and reviewed",
];

const compliance = [
  { label: "Regulation", value: `Authorised by ${brand.regulator}` },
  { label: "Licence", value: brand.licence },
  { label: "Client money", value: "Segregated escrow held by [Custodian]" },
  { label: "Audit", value: "Annual external audit of client-money controls" },
  { label: "Data protection", value: "Personal data encrypted and never sold" },
];

export default function SecurityPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Security", href: "/security" }]}
        eyebrow="Investor protection"
        title="Protected by structure,"
        accent="not by promises."
        intro="Trust has to be built into how money moves. These safeguards apply to every account and every listing, whatever the size of your investment."
      />

      <Section aria-labelledby="flow-title">
        <Container className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
          <SectionHeading
            id="flow-title"
            eyebrow="Escrow"
            title="Your money never touches"
            accent="our accounts."
            body="Commitments go straight to segregated escrow held by [Custodian]. Funds move to the company only when a round closes, and payouts come back the same way."
          />
          <div className="reveal">
            <EscrowFlow />
          </div>
        </Container>
      </Section>

      <Section aria-labelledby="pillars-title" className="border-y border-sand-200 bg-sand-50">
        <Container>
          <SectionHeading id="pillars-title" eyebrow="Six safeguards" title="Layers of protection" accent="on every account." align="center" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pillars.map((p) => (
              <Card key={p.title} className="reveal p-7 transition-shadow duration-500 hover:shadow-lift">
                <IconTile name={p.icon} />
                <h3 className="mt-6 text-lg font-semibold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{p.body}</p>
              </Card>
            ))}
          </div>
        </Container>
      </Section>

      <Section aria-labelledby="account-title">
        <Container className="grid gap-6 lg:grid-cols-2">
          <Card className="reveal p-7 sm:p-10">
            <IconTile name="lock" />
            <h2 id="account-title" className="mt-6 text-2xl font-semibold">Your account</h2>
            <ul className="mt-6 space-y-3 text-ink-700">
              {accountSecurity.map((a) => (
                <CheckItem key={a} tone="success">
                  {a}
                </CheckItem>
              ))}
            </ul>
          </Card>

          <Card className="reveal p-7 sm:p-10">
            <IconTile name="scale" />
            <h2 className="mt-6 text-2xl font-semibold">Compliance at a glance</h2>
            <dl className="mt-6 divide-y divide-sand-200">
              {compliance.map((c) => (
                <div key={c.label} className="flex flex-col gap-1 py-3.5 sm:flex-row sm:justify-between sm:gap-6">
                  <dt className="text-sm text-ink-500">{c.label}</dt>
                  <dd className="text-sm font-semibold text-ink-900 sm:text-right">{c.value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <div className="reveal flex gap-4 rounded-2xl border border-navy-100 bg-navy-50 p-6 lg:col-span-2">
            <Icon name="mail" className="mt-0.5 size-5 shrink-0 text-navy-700" />
            <p className="text-sm leading-relaxed text-ink-700">
              <strong className="font-semibold text-ink-900">Spotted something suspicious?</strong> We will never ask for
              your password or one-time code. Report phishing or a security concern to{" "}
              <a href={`mailto:${brand.supportEmail}`} className="font-semibold text-navy-700 underline-offset-4 hover:underline">
                {brand.supportEmail}
              </a>
              .
            </p>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
