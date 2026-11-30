import Link from "next/link";
import { getViewer } from "@/lib/api/investor-data";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import type { KycStatus } from "@/types/auth";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";


const copy: Record<Exclude<KycStatus, "approved">, { text: string; action?: string; tone: "caution" | "neutral" | "danger" }> = {
  not_started: { text: "Finish your identity check to deposit and invest.", action: "Continue", tone: "caution" },
  pending: { text: "We're checking your identity. We'll let you know in the app and by email.", tone: "neutral" },
  rejected: { text: "We couldn't verify your identity.", action: "See why", tone: "danger" },
};

const tones = {
  caution: "bg-caution-50 text-caution-700",
  neutral: "bg-sand-50 text-ink-700",
  danger: "bg-danger-50 text-danger-700",
};

/** Under the top bar on every app screen until KYC is approved. A banner, never a wall. */
export async function KycBanner() {
  const viewer = await getViewer();
  if (viewer.state !== "signed_in" || viewer.user.kycStatus === "approved") return null;

  const { text, action, tone } = copy[viewer.user.kycStatus];
  return (
    <div className={cn("border-b border-sand-200 px-4 py-3 text-sm sm:px-6 lg:px-10", tones[tone])}>
      <p className="mx-auto flex max-w-5xl items-start gap-2.5">
        <Icon name={tone === "neutral" ? "clock" : "fingerprint"} className="mt-0.5 size-4 shrink-0" />
        <span className="min-w-0 flex-1">
          {text}
          {action && (
            <>
              {" "}
              <Link href={IDENTITY_PATH} className="font-semibold whitespace-nowrap underline underline-offset-4">
                {action}
              </Link>
            </>
          )}
        </span>
      </p>
    </div>
  );
}
