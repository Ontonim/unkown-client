import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { getDevices } from "@/lib/api/account-data";
import type { User } from "@/types/auth";
import { AppPage } from "@/components/app-shell/AppShell";
import { AccountNav, PageHeader, TaskLayout } from "@/components/app-shell/PageLayout";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { DeviceList } from "@/components/account/DeviceList";
import { PasswordForm } from "@/components/account/PasswordForm";
import { TwoFactorSection } from "@/components/account/TwoFactorSection";
import { ErrorState } from "@/components/ui";
import { SecuritySkeleton } from "@/components/skeletons/ScreenSkeletons";

export const metadata: Metadata = { title: "Security · Account" };

export default function SecurityPage() {
  return (
    <AppPage>
      <PageHeader back={{ href: "/app/account", label: "Account" }} title="Security" />
      <TaskLayout className="mt-6" aside={<AccountNav current="/app/account/security" />}>
        <Suspense fallback={<SecuritySkeleton />}>
          <SignedIn path="/app/account/security">{(user) => <SecurityData user={user} />}</SignedIn>
        </Suspense>
      </TaskLayout>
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
    <div className="space-y-10">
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
