import type { User } from "@/types/auth";
import type { DepositOption, WalletSummary, WalletTransaction, WithdrawalAddress, WithdrawalQuote } from "@/types/wallet";
import type { KycState } from "@/types/kyc";
import type { OpportunitySummary, OpportunityDetail } from "@/types/opportunity";
import type { LiveResponse } from "@/types/live";
import type { CompanyDetail, ProductDetail, ProductSummary, RoundInfo } from "@/types/browse";
import type { InvestEstimate, Investment } from "@/types/investment";

/** Test data builders: a valid default, with any field overridable. */

export const makeUser = (over: Partial<User> = {}): User => ({
  id: "3f1c2b9e-6d41-4f0a-9d0b-5a3f0f6c1a11",
  publicId: "4829175036",
  username: "amina_rahman",
  phone: "+8801712345678",
  role: "USER",
  status: "ACTIVE",
  kycStatus: "not_started",
  twoFactorEnabled: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  ...over,
});

/** The same user as the API sends it (login, OTP verify, refresh, GET /me). Decodes to makeUser(). */
export const makeApiUser = (over: Record<string, unknown> = {}) => ({
  id: "3f1c2b9e-6d41-4f0a-9d0b-5a3f0f6c1a11",
  publicId: "4829175036",
  username: "amina_rahman",
  mobile: "+8801712345678",
  role: "USER",
  status: "ACTIVE",
  createdAt: "2026-01-01T00:00:00.000Z",
  ...over,
});

/** A token response from POST /auth/login, /auth/otp/verify or /auth/refresh. */
export const makeTokenBody = (over: Record<string, unknown> = {}) => ({
  tokenType: "Bearer",
  accessToken: "access.jwt.token",
  expiresIn: 900,
  refreshToken: "refresh-token-0123456789abcdef",
  user: makeApiUser(),
  ...over,
});

export const makeWalletSummary = (over: Partial<WalletSummary> = {}): WalletSummary => ({
  currency: "USD",
  totalCents: 648_240,
  availableCents: 65_000,
  lockedLowRiskCents: 400_000,
  inHighRiskCents: 163_240,
  pendingCents: 20_000,
  unwithdrawnProfitCents: 1_990,
  nextUnlockAt: "2026-12-14T15:17:00.000Z",
  nextPayoutAt: "2026-11-30T15:17:00.000Z",
  ...over,
});

export const makeDepositOption = (over: Partial<DepositOption> = {}): DepositOption => ({
  asset: "USDT",
  network: "TRC20",
  depositsOpen: true,
  withdrawalsOpen: true,
  minDepositCents: 1_000,
  minWithdrawalCents: 2_000,
  confirmationsRequired: null,
  typicalMinutes: 3,
  ...over,
});

export const makeTransaction = (over: Partial<WalletTransaction> = {}): WalletTransaction => ({
  id: "txn_1",
  type: "deposit",
  status: "pending",
  currency: "USD",
  amountCents: 101_990,
  feeCents: 0,
  reference: "DEP-10482",
  investmentId: null,
  createdAt: "2026-11-30T15:17:04.000Z",
  completedAt: null,
  crypto: {
    asset: "USDT",
    network: "TRC20",
    address: "TXYZ1234abcd5678efgh9112ijkm3456mn",
    txHash: null,
    explorerUrl: null,
    confirmations: 12,
    confirmationsRequired: 20,
  },
  ...over,
});

export const makeWithdrawalQuote = (over: Partial<WithdrawalQuote> = {}): WithdrawalQuote => ({
  quoteId: "q_1",
  currency: "USD",
  amountCents: 101_990,
  profitPartCents: 1_990,
  feeCents: 50,
  networkFeeCents: 100,
  receiveCents: 101_840,
  asset: "USDT",
  network: "TRC20",
  arrivesBy: "2026-11-30T16:17:00.000Z",
  expiresAt: "2026-11-30T15:32:00.000Z",
  ...over,
});

export const makeWithdrawalAddress = (over: Partial<WithdrawalAddress> = {}): WithdrawalAddress => ({
  id: "wa_1",
  label: "My Trust Wallet",
  asset: "USDT",
  network: "TRC20",
  address: "TXYZ1234abcd5678efgh9112ijkm3456mn",
  status: "ready",
  readyAt: "2026-12-01T15:17:00.000Z",
  createdAt: "2026-11-30T15:17:00.000Z",
  ...over,
});

/** A KYC check with every step saved and not yet sent. Override parts to model other states. */
export const makeKycState = (over: Partial<KycState> = {}): KycState => ({
  status: "not_started",
  rejection: null,
  personal: { fullName: "Amina Rahman", dateOfBirth: "1990-04-21", nationality: "BD" },
  address: { line1: "12 Lake Road", line2: null, city: "Dhaka", postcode: "1212", country: "BD" },
  document: { type: "passport", uploadedAt: "2026-11-28T10:00:00.000Z" },
  selfie: { uploadedAt: "2026-11-28T10:02:00.000Z" },
  submittedAt: null,
  reviewedAt: null,
  ...over,
});

export const makeProductSummary = (over: Partial<ProductSummary> = {}): ProductSummary => ({
  slug: "dhaka-tea-co-premium-blend",
  name: "Premium tea blend",
  imageUrl: null,
  images: [],
  category: "food_and_drink",
  company: { slug: "dhaka-tea-co", name: "Dhaka Tea Co", logoUrl: null, countries: ["BD", "GB"] },
  plans: ["high_risk", "low_risk"],
  estimate: { minPercent: 4.2, maxPercent: 7.5, basis: "history_90d" },
  unitsSold30d: 8420,
  campaign: {
    status: "live",
    currency: "USD",
    targetCapCents: 5_000_000,
    poolCents: 3_200_000,
    investorCount: 214,
    startsAt: "2026-11-20T09:00:00.000Z",
    endsAt: "2026-12-05T13:00:00.000Z",
  },
  watched: false,
  funding: null,
  ...over,
});

export const makeProductDetail = (over: Partial<ProductDetail> = {}): ProductDetail => ({
  ...makeProductSummary(),
  description: "A black tea blend grown in Sylhet.",
  metrics: {
    currency: "USD",
    unitsSold30d: 8420,
    revenue30dCents: 4_210_000,
    stockInMarket: 3150,
    marginPercent: 18,
    priceCents: 500,
  },
  investorSharePercent: 40,
  limits: { minInvestmentCents: 5_000, maxInvestmentCents: 500_000, spaceLeftCents: 1_800_000 },
  risks: ["Tea prices rose 12% last year."],
  documents: [{ id: "doc_1", title: "2025 accounts", type: "pdf", sizeBytes: 482_113 }],
  dataUpdatedAt: "2026-11-29T15:00:00.000Z",
  live: true,
  ...over,
});

export const makeCompanyDetail = (over: Partial<CompanyDetail> = {}): CompanyDetail => ({
  legalName: "Dhaka Tea Company Limited",
  tagline: "Black tea, grown and packed in Sylhet.",
  legalStructure: "private_limited",
  registrationNumber: "C-118220",
  tradeLicenseNumber: "TRAD/DNCC/012345",
  website: "https://dhakatea.example",
  address: { line: "House 12, Road 5", city: "Dhaka", postalCode: "1212", country: "BD" },
  contactEmail: "investors@dhakatea.example",
  contactPhone: "+8801712345678",
  socialLinks: { linkedin: "https://linkedin.com/company/dhakatea" },
  leaders: [{ name: "Nadia Rahman", role: "Managing Director", linkedinUrl: null }],
  certifications: ["BSTI"],
  annualRevenueCents: 125_000_000,
  auditor: "Rahman Rahman Huq",
  bankName: "BRAC Bank",
  trustChecks: ["registration", "tax"],
  slug: "dhaka-tea-co",
  name: "Dhaka Tea Co",
  logoUrl: null,
  verified: true,
  category: "food_and_drink",
  countries: ["BD", "GB"],
  foundedYear: 2018,
  employees: 85,
  about: "We grow, pack and sell black tea.",
  salesChannels: ["Retail shops", "Online"],
  currency: "USD",
  valuationCents: 420_000_000,
  dailyRevenueCents: 148_000,
  paidToInvestorsCents: 18_600_000,
  investorCount: 1940,
  revenue12m: [{ month: "2025-12", revenueCents: 3_900_000 }],
  liveCampaigns: [makeProductSummary()],
  trackRecord: [
    { productName: "Premium tea blend", round: 2, raisedCents: 6_000_000, estimatedPercent: 6, actualPercent: 6.8, closedAt: "2026-08-01T00:00:00.000Z" },
  ],
  pastRounds: [],
  documents: [],
  following: false,
  ...over,
});

export const makeInvestment = (over: Partial<Investment> = {}): Investment => ({
  id: "inv_8f2c",
  product: { slug: "dhaka-tea-co-premium-blend", name: "Premium tea blend", imageUrl: null, companyName: "Dhaka Tea Co" },
  plan: "high_risk",
  lockDays: 1,
  currency: "USD",
  amountCents: 100_000,
  status: "active",
  autoRenew: true,
  createdAt: "2026-11-29T15:17:00.000Z",
  maturesAt: "2026-11-30T15:17:00.000Z",
  cancellableUntil: "2026-11-29T15:32:00.000Z",
  startUnitValue: 120,
  currentUnitValue: 121.38,
  currentValueCents: 101_150,
  result: null,
  renewedFromId: null,
  renewedToId: null,
  round: null,
  ...over,
});

export const makeInvestEstimate = (over: Partial<InvestEstimate> = {}): InvestEstimate => ({
  currency: "USD",
  amountCents: 100_000,
  returnsAt: "2026-12-14T15:17:00.000Z",
  goodCents: 103_100,
  expectedCents: 102_200,
  poorCents: 100_000,
  basis: "history_90d",
  ...over,
});

export const makeOpportunitySummary = (over: Partial<OpportunitySummary> = {}): OpportunitySummary => ({
  slug: "northwind-agritech",
  name: "Northwind Agritech",
  initials: "NA",
  logoUrl: null,
  sector: "agriculture",
  city: "Nairobi",
  country: "KE",
  summary: "Cold-chain storage for smallholder farmers.",
  instrument: "revenue_share_note",
  projectedReturn: { minPercent: 12, maxPercent: 16 },
  termMonths: 36,
  minInvestmentCents: 50_000,
  targetRaiseCents: 100_000_000,
  raisedCents: 25_000_000,
  investorCount: 120,
  risk: "moderate",
  status: "open",
  opensAt: "2026-01-01T00:00:00.000Z",
  closesAt: "2026-01-11T00:00:00.000Z",
  ...over,
});

export const makeOpportunityDetail = (over: Partial<OpportunityDetail> = {}): OpportunityDetail => ({
  ...makeOpportunitySummary(),
  founded: 2018,
  employees: 85,
  overview: "Longer description.",
  highlights: ["Profitable since 2022"],
  risks: ["Currency risk"],
  useOfFunds: [{ label: "Equipment", percent: 100 }],
  financials: [{ label: "Revenue", value: "$4.2M" }],
  quarterlyRevenue: [],
  diligence: [],
  documents: [],
  ...over,
});

export const makeLiveResponse = (over: Partial<LiveResponse> = {}): LiveResponse => ({
  updatedAt: "2026-01-01T12:00:00.000Z",
  committedTodayCents: 1_234_500,
  investorsToday: 9,
  flow: { intervalSeconds: 5, pointsCents: [10_000, 25_000] },
  nextClosing: null,
  events: [],
  ...over,
});

/**
 * A Low risk funding round: the company puts in $20,000 and raises $30,000 at
 * a 7%–10% return (the exact one hidden), raising until 15 Dec, working until 30 Dec, paid out 31 Dec.
 */
export const makeRoundInfo = (over: Partial<RoundInfo> = {}): RoundInfo => ({
  model: "round",
  plan: "low_risk",
  ownContributionCents: 2_000_000,
  returnRange: { minPercent: 7, maxPercent: 10 },
  slotHours: [],
  slots: [],
  workEndsAt: "2026-12-30T00:00:00.000Z",
  payoutAt: "2026-12-31T00:00:00.000Z",
  releasedAt: null,
  ...over,
});

/** A High risk funding round with 4, 8 and 24 hour slots, each with an estimate in x. Their exact results are never sent before they end. */
export const makeSlotRound = (over: Partial<RoundInfo> = {}): RoundInfo =>
  makeRoundInfo({
    plan: "high_risk",
    ownContributionCents: null,
    returnRange: null,
    slotHours: [4, 8, 24],
    slots: [
      { slotHours: 4, minX: 0.5, maxX: 1.5 },
      { slotHours: 8, minX: 0, maxX: 2 },
      { slotHours: 24, minX: 0, maxX: 4 },
    ],
    workEndsAt: null,
    payoutAt: null,
    ...over,
  });

/** A product raising money as a funding round, open from 6 to 15 Dec with a $30,000 target. */
export const makeRoundProduct = (round: RoundInfo = makeRoundInfo(), over: Partial<ProductDetail> = {}): ProductDetail =>
  makeProductDetail({
    plans: [round.plan],
    estimate: null,
    funding: round,
    campaign: {
      status: "live",
      currency: "USD",
      targetCapCents: 3_000_000,
      poolCents: 1_200_000,
      investorCount: 40,
      startsAt: "2026-12-06T00:00:00.000Z",
      endsAt: "2026-12-15T23:59:59.000Z",
    },
    ...over,
  });
