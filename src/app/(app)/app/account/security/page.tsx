import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { getDevices } from "@/lib/api/account-data";
import type { User } from "@/types/auth";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { DeviceList } from "@/components/account/DeviceList";
import { PasswordForm } from "@/components/account/PasswordForm";
import { TwoFactorSection } from "@/components/account/TwoFactorSection";
import { ErrorState, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Security · Account" };

export default function SecurityPage() {
  return (
    <AppPage>
      <BackLink fallback="/app/account" label="Account" />
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-900">Security</h1>
      <div className="mt-6">
        <Suspense fallback={<SecuritySkeleton />}>
          <SignedIn path="/app/account/security">{(user) => <SecurityData user={user} />}</SignedIn>
        </Suspense>
      </div>
    </AppPage>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="text-lg font-semibold text-ink-900">
        {title}
      </h2>
      {children}
    </section>
  );
}

async function SecurityData({ user }: { user: User }) {
  const devices = await getDevices();
  return (
    <div className="max-w-xl space-y-10">
      <Section id="two-factor-title" title="Two-step sign-in">
        <TwoFactorSection enabled={user.twoFactorEnabled} />
      </Section>
      <Section id="devices-title" title="Signed-in devices">
        {devices.ok ? <DeviceList initial={devices.data} /> : <ErrorState title="Your devices didn't load" message={devices.error.message} className="rounded-2xl border border-sand-200 py-8" />}
      </Section>
      <Section id="password-title" title="Change password">
        <PasswordForm />
      </Section>
    </div>
  );
}

function SecuritySkeleton() {
  return (
    <div className="max-w-xl space-y-6">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </div>
  );
}
