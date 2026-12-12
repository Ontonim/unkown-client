import { Icon } from "./Icon";
import type { AvailabilityState } from "@/hooks/shared/useAvailability";

/**
 * "Checking…" and "Available" under a field. A taken value is shown as the
 * field's error instead, so it is read out with the input.
 */
export function AvailabilityHint({ state, available }: { state: AvailabilityState; available: string }) {
  if (state.status === "checking") return <span role="status">Checking…</span>;
  if (state.status !== "available") return null;
  return (
    <span role="status" className="flex items-center gap-1.5 text-success-700">
      <Icon name="check" className="size-3" strokeWidth={2.4} />
      {available}
    </span>
  );
}
