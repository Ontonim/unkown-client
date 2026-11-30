"use server";

import { universalApi } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { clearSession, readSession } from "@/lib/api/cookies";
import { meResponse } from "@/lib/api/schemas/account";
import type { User } from "@/types/auth";

/**
 * The signed-in user (API endpoint 6, GET /me), or null when nobody is signed
 * in. For use inside server actions; server components read the viewer
 * through getViewer in @/lib/api/investor-data, which can't change cookies.
 */
export async function getCurrentUser(): Promise<User | null> {
  const session = await readSession();
  if (!session || !isApiConfigured()) return null;

  const res = checked(await universalApi({ endpoint: "/me" }), meResponse, "GET /me");
  if (!res.ok) {
    // An expired or revoked session: drop the stale cookie.
    if (res.unauthorized) await clearSession();
    return null;
  }
  return res.data;
}
