"use server";

import type { Deal, DocumentLink } from "@/types/opportunity";
import { universalApi } from "@/actions/universal-api";
import { isApiConfigured } from "@/lib/api/config";
import { errors } from "@/lib/api/errors";
import { fetchOpportunities, fetchOpportunity, type OpportunitiesData } from "@/lib/api/public-data";
import { readSession } from "@/lib/api/cookies";
import type { ActionResult } from "@/types/shared";

/**
 * Opportunities: API endpoints 9–11.
 * The two reads are cached (see lib/api/public-data.ts) and return sample
 * listings until API_BASE_URL is set.
 */

/** Every open round, plus the totals shown at the top of /opportunities. */
export async function getOpportunities(): Promise<OpportunitiesData> {
  return fetchOpportunities();
}

/** One listing for its detail page, or null when it does not exist. */
export async function getOpportunity(slug: string): Promise<Deal | null> {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  return fetchOpportunity(slug);
}

/** A short-lived download link for a data-room document. Needs a signed-in investor with approved KYC. */
export async function getDocumentLink(slug: string, documentId: string): Promise<ActionResult<DocumentLink>> {
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };
  if (!(await readSession())) return { ok: false, error: { code: "unauthenticated", message: "Sign in to open documents.", status: 401 } };

  const res = await universalApi<DocumentLink>({
    endpoint: `/opportunities/${encodeURIComponent(slug)}/documents/${encodeURIComponent(documentId)}`,
  });
  if (!res.ok && res.error.code === "kyc_required") {
    return { ok: false, error: { ...res.error, message: "Complete your identity check to open the data room." } };
  }
  return res.ok ? { ok: true, data: res.data } : { ok: false, error: res.error };
}
