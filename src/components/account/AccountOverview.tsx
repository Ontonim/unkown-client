import Link from "next/link";
import type { ReactNode } from "react";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import { SECURITY_PATH } from "@/lib/notifications/notifications";
import { TEAMS_PATH } from "@/lib/teams/teams";
import { HELP_PATH } from "@/lib/navigation/app";
import type { KycStatus, User } from "@/types/auth";
import { initialsOf } from "@/lib/browse/format";
import { BrandPanel } from "@/components/app-shell/BrandPanel";
import { Icon, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { SignOutButton } from "./SignOutButton";

const kycLabels: Record<KycStatus, { label: string; tone: string }> = {
  not_started: { label: "Not started", tone: "bg-caution-50 text-caution-700" },
  pending: { label: "Being checked", tone: "bg-sand-100 text-ink-700" },
  approved: { label: "Verified", tone: "bg-success-50 text-success-700" },
  rejected: { label: "Not verified", tone: "bg-danger-50 text-danger-700" },
};

function SettingRow({ href, icon, label, aside }: { href: string; icon: IconName; label: string; aside?: ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex min-h-14 items-center gap-3.5 px-4 py-3 transition-colors hover:bg-navy-50/60 sm:px-5">
        <Icon name={icon} className="size-5 shrink-0 text-navy-700" />
        <span className="min-w-0 flex-1 text-[15px] font-medium text-ink-900">{label}</span>
        {aside}
        <Icon name="chevronRight" className="size-4 shrink-0 text-navy-500" />
      </Link>
    </li>
  );
}

const badge = (text: string, tone: string) => <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", tone)}>{text}</span>;

/**
 * Account (docs/investor-app-plan.md, Account): who is signed in, then the
 * settings list, each row 56 px tall, and Sign out.
 */
export function AccountOverview({ user }: { user: User }) {
  const kyc = kycLabels[user.kycStatus];
  return (
    <div className="space-y-5">
      <BrandPanel className="rounded-3xl">
        <section aria-label="Your details" className="flex items-center gap-4 p-6 sm:p-7">
          <span aria-hidden="true" className="label-mono flex size-14 shrink-0 items-center justify-center rounded-2xl bg-green-700 text-base text-white">
            {initialsOf(user.username)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xl font-semibold break-all text-white">{user.username}</p>
            {user.publicId && <p className="tabular mt-1 text-sm text-navy-100">Account number {user.publicId}</p>}
            {user.phone && <p className="tabular mt-0.5 text-sm text-navy-100">{user.phone}</p>}
          </div>
          {user.kycStatus === "approved" && (
            <span className="hidden items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1 text-xs font-semibold text-white sm:inline-flex">
              <Icon name="check" className="size-3.5" />
              Verified
            </span>
          )}
        </section>
      </BrandPanel>

      <nav aria-label="Settings">
        <ul className="divide-y divide-sand-200 overflow-hidden rounded-2xl border border-sand-200">
          <SettingRow href={IDENTITY_PATH} icon="fingerprint" label="Identity check" aside={badge(kyc.label, kyc.tone)} />
          <SettingRow href={TEAMS_PATH} icon="users" label="Team" />
          <SettingRow href="/app/wallet/addresses" icon="wallet" label="Withdrawal addresses" />
          <SettingRow
            href={SECURITY_PATH}
            icon="shield"
            label="Security"
            aside={user.twoFactorEnabled ? badge("2-step on", "bg-success-50 text-success-700") : badge("2-step off", "bg-sand-100 text-ink-700")}
          />
          <SettingRow href="/app/account/statements" icon="document" label="Statements" />
          <SettingRow href="/app/account/notifications" icon="bell" label="Email notifications" />
          <SettingRow href={HELP_PATH} icon="quote" label="Help and guides" />
        </ul>
      </nav>

      <div className="overflow-hidden rounded-2xl border border-sand-200">
        <SignOutButton />
      </div>
    </div>
  );
}
