import { cache } from "react";
import { universalApi, type ApiResult } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import type { Decoder } from "@/lib/api/decode";
import { isApiConfigured } from "@/lib/api/config";
import { readSession } from "@/lib/api/cookies";
import { errors } from "@/lib/api/errors";
import { meResponse, unreadCount, walletSummary } from "@/lib/api/schemas/account";
import { kycState } from "@/lib/api/schemas/kyc";
import type { User } from "@/types/auth";
import type { ApiError } from "@/types/shared";
import type { UnreadCount } from "@/types/notifications";
import type { WalletSummary } from "@/types/wallet";
import type { KycState } from "@/types/kyc";

/**
 * Reads for the signed-in investor app (/app). Server-only: server components
 * call these directly. Each one is wrapped in React `cache`, so the layout and
 * the page share one API call per request.
 *
 * There is no sample data here. Without an API, or when the API answers in a
 * shape that doesn't match docs/backend-docs (02-app-shell.md, 03-identity-check.md), each read returns an
 * error and the screen shows its error state.
 */

export type Viewer =
  | { state: "signed_out" }
  | { state: "unavailable"; error: ApiError }
  | { state: "signed_in"; user: User };

/**
 * Who is looking at the app. Cookies can't be changed while a page renders,
 * so an expired session is reported as signed out and the page sends the
 * visitor to sign in, where the new session replaces the old cookie.
 */
export const getViewer = cache(async (): Promise<Viewer> => {
  const session = await readSession();
  if (!session) return { state: "signed_out" };
  if (!isApiConfigured()) return { state: "unavailable", error: errors.notConfigured() };

  const res = checked(await universalApi({ endpoint: "/me" }), meResponse, "GET /me");
  if (res.ok) return { state: "signed_in", user: res.data };
  if (res.unauthorized) return { state: "signed_out" };
  return { state: "unavailable", error: res.error };
});

async function signedInRead<T>(endpoint: string, decode: Decoder<T>): Promise<ApiResult<T>> {
  if (!isApiConfigured()) return { ok: false, status: 503, error: errors.notConfigured(), durationMs: 0 };
  return checked(await universalApi({ endpoint }), decode, `GET ${endpoint}`);
}

/** GET /wallet/summary: the balance chip, Home and the Wallet tab. */
export const getWalletSummary = cache(
  (): Promise<ApiResult<WalletSummary>> => signedInRead("/wallet/summary", walletSummary),
);

/** GET /notifications/unread-count: the dot on the bell. */
export const getUnreadCount = cache(
  (): Promise<ApiResult<UnreadCount>> => signedInRead("/notifications/unread-count", unreadCount),
);

/** GET /kyc: the identity check screens. */
export const getKyc = cache((): Promise<ApiResult<KycState>> => signedInRead("/kyc", kycState));
