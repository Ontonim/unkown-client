/**
 * Pull to refresh (plan section 8): how far the page follows the finger, and
 * when letting go asks for fresh data. Pure, so it can be tested.
 */

/** Pull this far (after damping) and let go to refresh. */
export const PULL_THRESHOLD = 64;

/** The page never moves further than this, however far the finger goes. */
export const PULL_MAX = 96;

/** The finger moved `dy` px down; the page follows at half speed, up to PULL_MAX. Up is 0. */
export function pullDistance(dy: number): number {
  if (!Number.isFinite(dy) || dy <= 0) return 0;
  return Math.min(PULL_MAX, Math.round(dy / 2));
}
