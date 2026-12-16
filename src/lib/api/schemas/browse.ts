import type {
  CompanyDetail,
  CompanyTrust,
  DocumentLink,
  DocumentRef,
  HomeFeed,
  Page,
  ProductDetail,
  ProductList,
  ProductSummary,
  RoundInfo,
  ProductUpdate,
  Question,
  SalesSeries,
  TrustCheck,
  UnitValueSeries,
} from "@/types/browse";
import type { Plan } from "@/types/investment";
import {
  array,
  boolean,
  formatFailure,
  integer,
  isoDateTime,
  map,
  nullable,
  number,
  object,
  oneOf,
  string,
  withDefault,
  type DecodeFailure,
  type Decoder,
} from "@/lib/api/decode";
import { investment } from "@/lib/api/schemas/investment";

/**
 * Decoders for Step 3 (docs/backend-docs/04-browse.md): products, companies and Home.
 *
 * In lists, one broken item is dropped (and logged with its path) instead of
 * hiding the whole list. A single object that doesn't match fails as usual.
 */

const dropped = (what: string) => (f: DecodeFailure) =>
  console.error(`[api contract] dropped ${what}: ${formatFailure(f)}`);
const listOf = <T>(item: Decoder<T>, what: string) => array(item, { skipInvalid: true, onSkip: dropped(what) });

const planDecoder = oneOf(["high_risk", "low_risk"]);
const nullableInt = nullable(integer);

const roundInfo: Decoder<RoundInfo> = object({
  model: oneOf(["round"]),
  plan: oneOf(["high_risk", "low_risk"]),
  ownContributionCents: withDefault(nullableInt, null),
  returnRange: withDefault(nullable(object({ minPercent: number, maxPercent: number })), null),
  slotHours: withDefault(map(array(integer), (hours) => hours.filter((h) => [4, 8, 12, 16, 24].includes(h))), []),
  slots: withDefault(array(object({ slotHours: integer, minX: number, maxX: number }), { skipInvalid: true }), []),
  workEndsAt: withDefault(nullable(isoDateTime), null),
  payoutAt: withDefault(nullable(isoDateTime), null),
  releasedAt: withDefault(nullable(isoDateTime), null),
});

export const productSummary: Decoder<ProductSummary> = object({
  slug: string,
  name: string,
  imageUrl: nullable(string),
  images: withDefault(array(string, { skipInvalid: true }), []),
  category: string,
  company: object({ slug: string, name: string, logoUrl: nullable(string), countries: array(string) }),
  // A plan the app doesn't know yet is left out rather than failing the product.
  plans: map(array(string), (plans) => plans.filter((p): p is Plan => planDecoder(p).ok)),
  estimate: nullable(
    object({
      minPercent: number,
      maxPercent: number,
      basis: oneOf(["history_90d", "company_forecast"], "company_forecast"),
    }),
  ),
  unitsSold30d: integer,
  campaign: object({
    // An unknown status reads as "closed": nobody is offered an investment by mistake.
    status: oneOf(["scheduled", "live", "fully_funded", "closed", "completed"], "closed"),
    currency: string,
    targetCapCents: integer,
    poolCents: integer,
    investorCount: integer,
    startsAt: isoDateTime,
    endsAt: isoDateTime,
  }),
  watched: withDefault(boolean, false),
  // A product from before funding rounds is classic.
  funding: withDefault(nullable(roundInfo), null),
});

const documentRef: Decoder<DocumentRef> = object({ id: string, title: string, type: string, sizeBytes: integer });

const productExtra = object({
  description: string,
  metrics: object({
    currency: string,
    unitsSold30d: nullableInt,
    revenue30dCents: nullableInt,
    stockInMarket: nullableInt,
    marginPercent: nullable(number),
    priceCents: nullableInt,
  }),
  investorSharePercent: number,
  limits: object({ minInvestmentCents: integer, maxInvestmentCents: integer, spaceLeftCents: integer }),
  risks: array(string),
  documents: listOf(documentRef, "document"),
  dataUpdatedAt: isoDateTime,
  live: boolean,
});

export const productDetail: Decoder<ProductDetail> = (input, path) => {
  const summary = productSummary(input, path);
  if (!summary.ok) return summary;
  const extra = productExtra(input, path);
  return extra.ok ? { ok: true, value: { ...summary.value, ...extra.value } } : extra;
};

export const productList: Decoder<ProductList> = object({
  data: listOf(productSummary, "product"),
  nextCursor: nullable(string),
  facets: object({
    categories: listOf(object({ id: string, label: string, count: integer }), "category facet"),
    countries: listOf(object({ code: string, count: integer }), "country facet"),
  }),
});

export const productPage: Decoder<Page<ProductSummary>> = object({
  data: listOf(productSummary, "product"),
  nextCursor: nullable(string),
});

export const unitValueSeries: Decoder<UnitValueSeries> = object({
  range: oneOf(["1D", "7D", "1M", "6M", "ALL"]),
  interval: oneOf(["1h", "1d"]),
  candles: listOf(object({ t: isoDateTime, o: number, h: number, l: number, c: number }), "candle"),
  updatedAt: isoDateTime,
});

export const salesSeries: Decoder<SalesSeries> = object({
  range: oneOf(["30D", "6M", "12M"]),
  currency: string,
  interval: oneOf(["1d", "1mo"]),
  points: listOf(
    object({
      period: string,
      unitsSold: integer,
      revenueCents: integer,
      profitCents: integer,
      paidToInvestorsCents: integer,
    }),
    "sales point",
  ),
});

const update: Decoder<ProductUpdate> = object({ id: string, title: string, body: string, postedAt: isoDateTime });
export const updatePage: Decoder<Page<ProductUpdate>> = object({
  data: listOf(update, "update"),
  nextCursor: nullable(string),
});

export const question: Decoder<Question> = object({
  id: string,
  body: string,
  askedBy: string,
  askedAt: isoDateTime,
  answer: nullable(object({ body: string, answeredAt: isoDateTime })),
});
export const questionPage: Decoder<Page<Question>> = object({
  data: listOf(question, "question"),
  nextCursor: nullable(string),
});

const SOCIAL_NETWORKS = ["linkedin", "facebook", "instagram", "youtube", "x"] as const;
const TRUST_CHECK_IDS = ["registration", "tax", "address", "owner_identity", "bank_account", "financials", "site_visit"] as const;

/** Only known networks with a web address; anything else is dropped. */
const socialLinks: Decoder<CompanyTrust["socialLinks"]> = (input) => {
  const value: CompanyTrust["socialLinks"] = {};
  if (input && typeof input === "object" && !Array.isArray(input)) {
    for (const key of SOCIAL_NETWORKS) {
      const url = (input as Record<string, unknown>)[key];
      if (typeof url === "string" && /^https?:\/\//i.test(url)) value[key] = url;
    }
  }
  return { ok: true, value };
};

/** A check the app doesn't know yet is dropped, not shown as a tick. */
const trustChecks: Decoder<TrustCheck[]> = (input) => ({
  ok: true,
  value: Array.isArray(input) ? [...new Set(input.filter((c): c is TrustCheck => (TRUST_CHECK_IDS as readonly unknown[]).includes(c)))] : [],
});

const optionalText = withDefault(nullable(string), null);

export const companyDetail: Decoder<CompanyDetail> = object({
  // Trust profile: every field optional, so an older API still loads the page.
  legalName: optionalText,
  tagline: optionalText,
  legalStructure: optionalText,
  registrationNumber: optionalText,
  tradeLicenseNumber: optionalText,
  website: optionalText,
  address: withDefault(
    object({ line: nullable(string), city: nullable(string), postalCode: nullable(string), country: nullable(string) }),
    { line: null, city: null, postalCode: null, country: null },
  ),
  contactEmail: optionalText,
  contactPhone: optionalText,
  socialLinks,
  leaders: withDefault(listOf(object({ name: string, role: string, linkedinUrl: nullable(string) }), "leader"), []),
  certifications: withDefault(array(string), []),
  annualRevenueCents: withDefault(nullableInt, null),
  auditor: optionalText,
  bankName: optionalText,
  trustChecks,
  slug: string,
  name: string,
  logoUrl: nullable(string),
  verified: boolean,
  category: string,
  countries: array(string),
  foundedYear: nullableInt,
  employees: nullableInt,
  about: string,
  salesChannels: withDefault(array(string), []),
  currency: string,
  valuationCents: nullableInt,
  dailyRevenueCents: nullableInt,
  paidToInvestorsCents: integer,
  investorCount: integer,
  revenue12m: listOf(object({ month: string, revenueCents: integer }), "revenue month"),
  liveCampaigns: listOf(productSummary, "live campaign"),
  pastRounds: withDefault(
    listOf(object({ productName: string, plan: planDecoder, raisedCents: integer, actualPercent: withDefault(nullable(number), null), closedAt: isoDateTime }), "past round"),
    [],
  ),
  trackRecord: listOf(
    object({
      productName: string,
      round: integer,
      raisedCents: integer,
      estimatedPercent: number,
      actualPercent: number,
      closedAt: isoDateTime,
    }),
    "track record row",
  ),
  documents: withDefault(listOf(documentRef, "document"), []),
  following: withDefault(boolean, false),
});

export const homeFeed: Decoder<HomeFeed> = object({
  returningSoon: listOf(investment, "returning-soon investment"),
  suggested: listOf(productSummary, "suggested product"),
});

export const documentLink: Decoder<DocumentLink> = object({ url: string, expiresAt: isoDateTime });
