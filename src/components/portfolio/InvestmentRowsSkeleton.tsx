import { Skeleton } from "@/components/ui";

/** Rows shaped like Portfolio's investment rows: icon tile, name and plan, value and countdown. */
export function InvestmentRowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="divide-y divide-sand-200 rounded-2xl border border-sand-200">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex min-h-[72px] items-center gap-3 px-4 py-3">
          <Skeleton className="size-10 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <div className="flex flex-col items-end gap-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}
