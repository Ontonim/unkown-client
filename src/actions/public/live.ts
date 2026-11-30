"use server";

import type { LiveSnapshot } from "@/types/live";
import { errors } from "@/lib/api/errors";
import { fetchLive } from "@/lib/api/public-data";
import type { ActionResult } from "@/types/shared";

/**
 * Live activity for the homepage panel: API endpoint 12, GET /live.
 * Polled by the panel every 10 seconds; the read is cached for a few seconds.
 * data is null when no backend is configured: the panel then runs its
 * simulation, labelled "Sample data".
 */
export async function getLiveSnapshot(): Promise<ActionResult<LiveSnapshot | null>> {
  try {
    return { ok: true, data: await fetchLive() };
  } catch {
    return { ok: false, error: errors.network() };
  }
}
