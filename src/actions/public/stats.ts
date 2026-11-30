"use server";

import { fetchPlatform, fetchStats, type PlatformStats } from "@/lib/api/public-data";
import type { PlatformResponse } from "@/types/platform";

/**
 * Platform figures (API endpoint 13, GET /stats) and settings (endpoint 14,
 * GET /platform). Both are cached; both return the site's sample content
 * until API_BASE_URL is set.
 */

export async function getStats(): Promise<PlatformStats> {
  return fetchStats();
}

export async function getPlatform(): Promise<PlatformResponse & { sample: boolean }> {
  return fetchPlatform();
}
