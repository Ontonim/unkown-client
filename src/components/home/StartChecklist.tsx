import Link from "next/link";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import type { KycStatus } from "@/types/auth";
import { ButtonLink, Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { glassTile } from "@/components/app-shell/BrandPanel";

type Step = {
  title: string;
  /** Shown only on the current step. */
  body: string;
  done: boolean;
  action?: { label: string; href: string };
};

/**
 * The three steps from sign-up to a first investment, inside the Home panel.
 * The investor always sees how far they are and the one thing to do next,
 * instead of a single card with no context.
 */
export function StartChecklist({ kycStatus, hasMoney, hasInvested }: { kycStatus: KycStatus; hasMoney: boolean; hasInvested: boolean }) {
  const verified = kycStatus === "approved";
  const steps: Step[] = [
    {
      title: "Verify your identity",
      done: verified,
      ...(kycStatus === "pending"
        ? { body: "We're checking your details. You can look around while you wait.", action: { label: "See your identity check", href: IDENTITY_PATH } }
        : kycStatus === "rejected"
          ? { body: "We couldn't verify your identity. See why and try again.", action: { label: "See why", href: IDENTITY_PATH } }
          : { body: "It takes about 3 minutes: your details, address, a photo of your ID and a selfie.", action: { label: "Start identity check", href: IDENTITY_PATH } }),
    },
    {
      title: "Add money to your wallet",
      done: hasMoney || hasInvested,
      body: "Deposit with crypto. It shows in your wallet once the blockchain confirms it.",
      action: { label: "Add money", href: "/app/wallet/deposit" },
    },
    {
      title: "Make your first investment",
      done: hasInvested,
      body: "Pick a product, choose Low risk or High risk, and see the estimate before you confirm.",
      action: { label: "Explore products", href: "/app/explore" },
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const current = steps.findIndex((s) => !s.done);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-base font-semibold text-white">Three steps to your first investment</h2>
        <p className="tabular shrink-0 text-sm text-navy-200">
          {doneCount} of {steps.length} done
        </p>
      </div>

      <ol className="mt-4 space-y-1">
        {steps.map((s, i) => {
          const isCurrent = i === current;
          return (
            <li
              key={s.title}
              aria-current={isCurrent ? "step" : undefined}
              className={cn("rounded-2xl", isCurrent ? cn(glassTile, "p-4") : "px-4 py-2")}
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full",
                    s.done ? "bg-green-700 text-white" : isCurrent ? "border-2 border-green-400" : "border border-white/25",
                  )}
                >
                  {s.done && <Icon name="check" className="size-3.5" strokeWidth={2.6} />}
                </span>
                <span className={cn("min-w-0 flex-1 text-[15px] font-medium", s.done ? "text-navy-200 line-through decoration-navy-300/60" : "text-white")}>
                  <span className="sr-only">{s.done ? "Done: " : isCurrent ? "Next: " : "Later: "}</span>
                  {s.title}
                </span>
              </div>
              {isCurrent && (
                <div className="mt-2 pl-9">
                  <p className="text-sm text-navy-100">{s.body}</p>
                  {s.action && (
                    <ButtonLink href={s.action.href} variant="accent" arrow className="mt-4 w-full sm:w-auto">
                      {s.action.label}
                    </ButtonLink>
                  )}
                  {kycStatus === "pending" && i === 0 && (
                    <Link href="/app/explore" className="mt-3 block text-sm font-semibold text-white underline underline-offset-4 hover:underline sm:ml-4 sm:inline">
                      Browse products meanwhile
                    </Link>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
