import type { stats as sampleStats } from "@/data/site";
import { cn } from "@/lib/utils/cn";
import { CountUp } from "@/components/ui";

/** Large figures separated by hairlines. Sits directly on the canvas, no card. */
export function StatsBar({ stats, className }: { stats: typeof sampleStats; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 border-t border-ink-900/10 lg:grid-cols-4", className)}>
      {stats.map((stat, i) => (
        <div
          key={stat.label}
          className={cn(
            "flex flex-col-reverse gap-3 py-8 sm:py-10",
            i % 2 === 1 && "border-l border-ink-900/10 pl-5 sm:pl-8",
            i >= 2 && "border-t border-ink-900/10 lg:border-t-0",
            i === 2 && "lg:border-l lg:pl-8",
          )}
        >
          <dt className="label-mono text-ink-500">{stat.label}</dt>
          <dd className="display text-[2.5rem] text-ink-900 sm:text-6xl">
            <CountUp value={stat.value} decimals={stat.decimals} prefix={stat.prefix} suffix={stat.suffix} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
