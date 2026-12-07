import { kycSteps } from "@/lib/kyc/steps";
import type { KycStep } from "@/types/kyc";
import { cn } from "@/lib/utils/cn";
import { AsideCard } from "@/components/app-shell/PageLayout";

/** The identity check's steps in the side column on desktop, with the current one marked. */
export function KycStepsAside({ current }: { current: KycStep | "review" }) {
  const items = [...kycSteps.map((s) => ({ id: s.step as KycStep | "review", title: s.title })), { id: "review" as const, title: "Check and send" }];
  return (
    <AsideCard title="Identity check">
      <p className="text-sm text-ink-500">It takes about 3 minutes.</p>
      <ol className="mt-4 space-y-1">
        {items.map((s, i) => {
          const on = s.id === current;
          return (
            <li
              key={s.id}
              aria-current={on ? "step" : undefined}
              className={cn("flex min-h-10 items-center gap-3 rounded-xl px-2 text-sm", on ? "bg-navy-50 font-semibold text-navy-900" : "text-ink-700")}
            >
              <span
                className={cn(
                  "tabular flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  on ? "bg-navy-900 text-green-400" : "border border-sand-300 text-ink-500",
                )}
              >
                {i + 1}
              </span>
              {s.title}
            </li>
          );
        })}
      </ol>
    </AsideCard>
  );
}
