import { ScreenLoading, AddressFormSkeleton } from "@/components/skeletons/ScreenSkeletons";

/** Shown the moment a link to this screen is tapped, until the screen is ready. */
export default function Loading() {
  return (
    <ScreenLoading back task>
      <AddressFormSkeleton />
    </ScreenLoading>
  );
}
