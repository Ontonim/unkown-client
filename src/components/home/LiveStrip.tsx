import { fetchLive } from "@/lib/api/public-data";
import { LiveStripView } from "./LiveStripView";

/**
 * What happened on Unisonex today, said as a sentence rather than a row of
 * stat boxes. Without a backend, or if the feed fails, it shows nothing
 * rather than made-up figures.
 */
export async function LiveStrip() {
  let live: Awaited<ReturnType<typeof fetchLive>> = null;
  try {
    live = await fetchLive();
  } catch {
    return null;
  }
  if (!live) return null;

  return <LiveStripView initial={live} />;
}
