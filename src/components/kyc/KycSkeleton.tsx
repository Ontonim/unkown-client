import { Skeleton } from "@/components/ui";

export function KycSkeleton() {
  return (
    <div className="mx-auto max-w-xl">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-3 h-1 w-full" />
      <Skeleton className="mt-6 h-8 w-56" />
      <Skeleton className="mt-3 h-4 w-72" />
      <div className="mt-8 space-y-5">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}
