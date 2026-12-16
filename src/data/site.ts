/**
 * Site-wide settings and copy.
 *
 * IMPORTANT: figures, licence details, deals and testimonials in /src/data
 * are SAMPLE content for design purposes. Replace them with real, verifiable
 * data before launch — invented performance figures, regulatory claims or
 * testimonials on an investment platform are misleading and, in most
 * jurisdictions, a regulatory breach.
 */

import type { NavItem } from "@/types/shared";

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const brand = {
  name: "Unisonex",
  legalName: "Unisonex Ltd.",
  slogan: "Build Future Together",
  descriptor: "Investment & Growth Partnership Platform",
  tagline: "We invest your money in vetted businesses abroad. You keep the profit; we keep 2.5% of it.",
  // TODO: replace with your real regulator and licence number.
  regulator: "[Regulator name]",
  licence: "Licence No. [000000]",
  email: "invest@unisonex.example",
  supportEmail: "support@unisonex.example",
  phone: "+000 0000 000000",
  address: "[Registered office address]",
  hours: "Sun–Thu, 9:00–18:00",
};

/** False while the regulator or licence above is still a "[placeholder]": pages then leave the line out. */
export const hasLicenceDetails = !/\[.*\]/.test(`${brand.regulator} ${brand.licence}`);

/**
 * Institutional facts shown under the hero. Bracketed values are placeholders:
 * name only partners you have signed agreements with.
 */
export const trustFacts = [
  { label: "Regulated by", value: "[Regulator]" },
  { label: "Client money held by", value: "[Custodian]" },
  { label: "Financials audited by", value: "[Audit firm]" },
  { label: "Information security", value: "ISO 27001 [in progress]" },
];

/**
 * The two investor fees, both only on profit (decided 1 Dec 2026).
 * The transaction fee is taken from the profit when an investment pays out.
 * The withdrawal fee is taken from the profit part of a withdrawal
 * (withdrawals take profit first). The blockchain's network fee is always
 * the investor's, on top of these.
 */
export const payoutFeePercent = 2.5;
export const withdrawalFeePercent = 2.5;

/** An investor's four steps, from sign-up to payout: How it works and the app's Home guide. */
export const investorSteps: { title: string; time: string; body: string; detail: string[] }[] = [
  {
    title: "Verify your identity",
    time: "~10 min",
    body: "Create an account and complete KYC. We confirm who you are before you can open a data room.",
    detail: ["National ID or passport", "A selfie for liveness check", "Short suitability questions"],
  },
  {
    title: "Choose a business",
    time: "Your pace",
    body: "Every business abroad has a data room with audited financials, legal documents and our diligence report.",
    detail: ["Analyst report and risk rating", "Financials and bank statements", "Q&A with the founders"],
  },
  {
    title: "We invest it for you",
    time: "At close",
    body: "Add money to escrow. When the round closes, we invest it in the business with other investors' money, under one agreement.",
    detail: ["USDT into escrow", "Full refund if the round fails", "Your share confirmed in writing"],
  },
  {
    title: "Track and get paid",
    time: "Term length",
    body: `We collect what the business pays and follow its reports. From any profit we keep ${payoutFeePercent}% and pay you the rest.`,
    detail: ["Quarterly company reports", "Payout statement for every return", "Tax summary each year"],
  },
];

export const currency = { code: "USD", locale: "en-US" };

export const nav: NavItem[] = [
  { label: "How it works", href: "/how-it-works", description: "How we invest your money abroad and pay you the profit." },
  { label: "Opportunities", href: "/opportunities", description: "Businesses we are investing in now, with full data rooms." },
  { label: "Due diligence", href: "/due-diligence", description: "The five-stage review every business must pass." },
  { label: "Fees", href: "/fees", description: "Two fees, both only on profit. Try the calculator." },
  { label: "Security", href: "/security", description: "Escrow, KYC and how your money is protected." },
  { label: "FAQ", href: "/faq", description: "Straight answers to common questions." },
];

/** Navigation shown on /companies pages: the business-facing side of the platform. */
export const companyNav: NavItem[] = [
  { label: "Overview", href: "/companies", description: "How Unisonex funds businesses with investor capital." },
  { label: "How raising works", href: "/companies#process", description: "From application to funds in your account." },
  { label: "Who can apply", href: "/companies#eligibility", description: "Eligibility and the documents we need." },
  { label: "Terms", href: "/companies#terms", description: "How investors are paid back and what we ask of you." },
  { label: "Due diligence", href: "/due-diligence", description: "The five-stage review every business must pass." },
  { label: "FAQ", href: "/companies#faq", description: "Questions founders ask us." },
];

export const stats = [
  { value: 48.6, prefix: "$", suffix: "M", decimals: 1, label: "Raised by listed companies" },
  { value: 74, suffix: "", decimals: 0, label: "Companies funded" },
  { value: 12400, suffix: "+", decimals: 0, label: "Verified investors" },
  { value: 6, suffix: "%", decimals: 0, label: "Of applicants pass review" },
];

/** Company-page figures: [value, label]. SAMPLE — the API's /stats replaces them. */
export const companyStats: [string, string][] = [
  ["$48.6M", "Invested in businesses"],
  ["74", "Businesses funded"],
  ["9", "Countries"],
  ["31 days", "Median time a round is open"],
];

/** SAMPLE — share of declined applications by main reason. */
export const declineReasons = [
  { reason: "Financials did not reconcile to bank records", share: 31 },
  { reason: "Unrealistic projections or valuation", share: 24 },
  { reason: "Incomplete or unverifiable documents", share: 19 },
  { reason: "Ownership or governance concerns", share: 14 },
  { reason: "Adverse findings on directors", share: 12 },
];

export const diligenceStages = [
  {
    title: "Document verification",
    summary: "Incorporation, licences, tax registration and ownership checked against official records.",
    checks: [
      "Certificate of incorporation verified with the registrar",
      "Trade licence and tax registration confirmed as current",
      "Memorandum and articles reviewed for share classes and restrictions",
      "Registered address and operating premises confirmed",
    ],
    count: 1240,
    duration: "3–5 days",
  },
  {
    title: "Business & KYB checks",
    summary: "Directors and beneficial owners screened for sanctions, fraud and adverse media.",
    checks: [
      "Identity verification of every director and 10%+ shareholder",
      "Sanctions, PEP and adverse-media screening",
      "Credit and litigation history of the company and its founders",
      "Reference calls with customers and suppliers",
    ],
    count: 612,
    duration: "5–7 days",
  },
  {
    title: "Financial review",
    summary: "Accounts, bank statements and projections tested by our analysts.",
    checks: [
      "Two years of accounts reconciled to bank statements",
      "Revenue quality: concentration, recurrence and collection",
      "Projections stress-tested against sector benchmarks",
      "Valuation challenged and, where needed, renegotiated",
    ],
    count: 248,
    duration: "7–10 days",
  },
  {
    title: "Legal & governance",
    summary: "Cap table, contracts, litigation and investor rights reviewed by counsel.",
    checks: [
      "Cap table reconciled to share register",
      "Material contracts and IP ownership reviewed",
      "Open and threatened litigation disclosed and assessed",
      "Investor rights: information, pre-emption and tag-along",
    ],
    count: 121,
    duration: "5–7 days",
  },
  {
    title: "Investment committee",
    summary: "A final vote by our independent committee. Only then does a listing go live.",
    checks: [
      "Analyst presents the full diligence pack",
      "Independent members vote; any one can veto",
      "Risk rating assigned and disclosed on the listing",
      "Conditions set, e.g. escrow milestones or board seat",
    ],
    count: 74,
    duration: "1 week",
  },
];

export const testimonials = [
  // SAMPLE — replace with real, consented testimonials before launch.
  {
    quote:
      "The diligence report told me more about the business than the founders' own deck. I invested knowing exactly what the risks were.",
    name: "Sample investor",
    role: "Private investor, Dhaka",
  },
  {
    quote:
      "The review was tough and it should be. Once we were listed, investors arrived already convinced by the numbers.",
    name: "Sample founder",
    role: "CEO, logistics company",
  },
  {
    quote: "Paying a fee only on profit is what made me trust them. Their incentives are the same as mine.",
    name: "Sample investor",
    role: "Family office, Chattogram",
  },
];

export const riskWarning =
  "Investing in private businesses abroad involves risks, including illiquidity, lack of profit payments, loss of investment, currency movements and dilution. It should be done only as part of a diversified portfolio. Projected returns are estimates, not guarantees. Past performance is not a reliable indicator of future results.";

export const footerColumns = [
  {
    title: "Invest",
    links: [
      { label: "How it works", href: "/how-it-works" },
      { label: "Opportunities", href: "/opportunities" },
      { label: "Fees", href: "/fees" },
      { label: "Open an account", href: "/register" },
    ],
  },
  {
    title: "For companies",
    links: [
      { label: "Raise capital", href: "/companies" },
      { label: "Who can apply", href: "/companies#eligibility" },
      { label: "Apply to raise", href: "/companies/apply" },
    ],
  },
  {
    title: "Trust",
    links: [
      { label: "Security", href: "/security" },
      { label: "FAQ", href: "/faq" },
      { label: "Risk warning", href: "/legal/risk-warning" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of use", href: "/legal/terms" },
      { label: "Privacy policy", href: "/legal/privacy" },
      { label: "Complaints", href: "/legal/complaints" },
    ],
  },
];
