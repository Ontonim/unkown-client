import { countryName } from "@/lib/api/mappers";
import type { CompanyTrust, SocialNetwork, TrustCheck } from "@/types/browse";

/** How a company's trust profile reads on its page. Pure, so it can be tested. */

/** What Unisonex checks, in the order investors see them, with what each check means. */
export const TRUST_CHECKS: { id: TrustCheck; label: string; detail: string }[] = [
  { id: "registration", label: "Company registration", detail: "Registration number and trade license match the official record." },
  { id: "tax", label: "Tax registration", detail: "The company's tax number is registered and active." },
  { id: "address", label: "Head office address", detail: "The office address was confirmed." },
  { id: "owner_identity", label: "Owner's identity", detail: "The owner's national ID or passport was checked." },
  { id: "bank_account", label: "Business bank account", detail: "Money is paid into an account in the company's own name." },
  { id: "financials", label: "Financial statements", detail: "Last year's accounts or bank statements were reviewed." },
  { id: "site_visit", label: "Site visit", detail: "Our team visited the office or factory." },
];

const LEGAL_STRUCTURES: Record<string, string> = {
  private_limited: "Private limited company",
  public_limited: "Public limited company",
  partnership: "Partnership",
  sole_proprietorship: "Sole proprietorship",
  llp: "Limited liability partnership",
  other: "Other",
};

/** "private_limited" → "Private limited company"; unknown ids read as words. */
export function legalStructureLabel(id: string | null): string | null {
  if (!id) return null;
  return LEGAL_STRUCTURES[id] ?? id.replace(/[_-]+/g, " ").replace(/^./, (c) => c.toUpperCase());
}

/** "House 12, Road 5, Dhaka 1212, Bangladesh", or null when nothing was given. */
export function addressText(address: CompanyTrust["address"]): string | null {
  const city = [address.city, address.postalCode].filter(Boolean).join(" ");
  const parts = [address.line, city, address.country ? countryName(address.country) : null].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

export const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  linkedin: "LinkedIn",
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  x: "X",
};

/** The social pages in a fixed order, so the page doesn't reshuffle between visits. */
export function socialPages(links: CompanyTrust["socialLinks"]): { network: SocialNetwork; label: string; url: string }[] {
  return (Object.keys(SOCIAL_LABELS) as SocialNetwork[]).flatMap((network) => (links[network] ? [{ network, label: SOCIAL_LABELS[network], url: links[network]! }] : []));
}

/** "dhakatea.example" from "https://www.dhakatea.example/", for showing a link's address. */
export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** How many checks are done, and whether the profile has anything at all to show in "Company facts". */
export function trustSummary(company: CompanyTrust) {
  const done = TRUST_CHECKS.filter((c) => company.trustChecks.includes(c.id)).length;
  return { done, total: TRUST_CHECKS.length, complete: done === TRUST_CHECKS.length };
}

/** Only web addresses become links; anything else (a `javascript:` link, a typo) is shown as nothing. */
export const webUrl = (url: string | null): string | null => (url && /^https?:\/\/\S+$/i.test(url) ? url : null);
