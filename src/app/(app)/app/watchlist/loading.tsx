import { ScreenLoading, WatchlistSkeleton } from "@/components/skeletons/ScreenSkeletons";

/** Shown the moment a link to this screen is tapped, until the screen is ready. */
export default function Loading() {
  return (
    <ScreenLoading title="Watchlist">
      <WatchlistSkeleton />
    </ScreenLoading>
  );
}
