import Link from "next/link";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import type { KycStatus, User } from "@/types/auth";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { SignOutButton } from "./SignOutButton";

const kycLabels: Record<KycStatus, { label: string; tone: string }> = {
  not_started: { label: "Not started", tone: "bg-caution-50 text-caution-700" },
  pending: { label: "Being checked", tone: "bg-sand-100 text-ink-700" },
  approved: { label: "Verified", tone: "bg-success-50 text-success-700" },
  rejected: { label: "Not verified", tone: "bg-danger-50 text-danger-700" },
};

/** Who is signed in, their identity check, and sign out. */
export function AccountOverview({ user }: { user: User }) {
  const kyc = kycLabels[user.kycStatus];
  return (
    <div className="space-y-5">
      <section aria-label="Your details" className="rounded-2xl border border-sand-200 p-5">
        <p className="text-lg font-semibold break-all text-ink-900">{user.username}</p>
        {user.publicId && <p className="tabular mt-1 text-sm text-ink-500">Account number {user.publicId}</p>}
        {user.phone && <p className="tabular mt-0.5 text-sm text-ink-500">{user.phone}</p>}
      </section>

      <Link
        href={IDENTITY_PATH}
        className="flex min-h-14 items-center justify-between gap-4 rounded-2xl border border-sand-200 px-5 py-4 hover:bg-sand-50"
      >
        <span className="text-sm font-medium text-ink-900">Identity check</span>
        <span className="flex items-center gap-2">
          <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", kyc.tone)}>{kyc.label}</span>
          <Icon name="chevronRight" className="size-4 text-ink-400" />
        </span>
      </Link>

      <div className="overflow-hidden rounded-2xl border border-sand-200">
        <SignOutButton />
      </div>
    </div>
  );
}
