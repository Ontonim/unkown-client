import type { ReactNode } from "react";
import { IDENTITY_PATH, canEdit, firstOpenStep, isStepDone, isTakingLong, kycSteps, pathFor } from "@/lib/kyc/steps";
import { formatShortDate } from "@/lib/utils/format";
import type { KycState } from "@/types/kyc";
import { ButtonLink, Icon, StickyActionBar, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { BackLink } from "@/components/app-shell/BackLink";
import { AccountNav, TaskLayout } from "@/components/app-shell/PageLayout";
import { BrandPanel } from "@/components/app-shell/BrandPanel";
import { KycStepList } from "./KycStepList";

/** The identity check is part of Account: back to it, and the account's screens beside it on desktop. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <>
      <BackLink fallback="/app/account" label="Account" />
      <TaskLayout className="mt-4" aside={<AccountNav current={IDENTITY_PATH} />}>
        <div className="space-y-6">{children}</div>
      </TaskLayout>
    </>
  );
}

function Header({ icon, tone, title, children }: { icon: IconName; tone: "neutral" | "good" | "bad"; title: string; children: ReactNode }) {
  return (
    <div>
      <span
        className={cn(
          "flex size-14 items-center justify-center rounded-2xl",
          tone === "good" && "bg-success-50 text-success-700",
          tone === "bad" && "bg-danger-50 text-danger-700",
          tone === "neutral" && "bg-navy-50 text-navy-700",
        )}
      >
        <Icon name={icon} className="size-7" />
      </span>
      <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em] text-ink-900">{title}</h1>
      <div className="mt-2 space-y-2 text-[15px] text-ink-500">{children}</div>
    </div>
  );
}

/** /app/account/identity: what the investor needs to do next with their identity check. */
export function KycStatusView({ state }: { state: KycState }) {
  if (state.status === "approved") {
    return (
      <Frame>
        <Header icon="check" tone="good" title="You're verified">
          <p>
            {state.reviewedAt ? `Approved on ${formatShortDate(state.reviewedAt)}. ` : ""}
            You can add money, invest and withdraw. If your name, address or ID changes, contact support and we&apos;ll update it.
          </p>
        </Header>
        {/* What was checked, read-only, so the screen says more than one line. */}
        <KycStepList state={state} editable={false} />
        <StickyActionBar>
          <ButtonLink href="/app/wallet/deposit" size="lg" arrow>
            Add money
          </ButtonLink>
          <ButtonLink href="/app/explore" variant="secondary" size="lg">
            Explore products
          </ButtonLink>
        </StickyActionBar>
      </Frame>
    );
  }

  if (state.status === "pending") {
    const slow = isTakingLong(state);
    return (
      <Frame>
        <Header icon="clock" tone="neutral" title={slow ? "Taking longer than usual" : "We're checking your identity"}>
          <p>
            {state.submittedAt ? `Sent on ${formatShortDate(state.submittedAt)}. ` : ""}
            {slow
              ? "Some checks need a person to look at them. We'll email you and tell you here as soon as it's done."
              : "This usually takes less than a day. We'll tell you here and by email."}
          </p>
          <p>You can look around in the meantime.</p>
        </Header>
        <KycStepList state={state} editable={false} />
        <StickyActionBar>
          <ButtonLink href="/app" variant="secondary" size="lg">
            Back to home
          </ButtonLink>
        </StickyActionBar>
      </Frame>
    );
  }

  const next = pathFor(firstOpenStep(state));

  if (state.status === "rejected") {
    return (
      <Frame>
        <Header icon="alert" tone="bad" title="We couldn't verify your identity">
          <p className="rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-700">
            {state.rejection?.reason ?? "Something in your check didn't match."}
          </p>
          <p>Fix this step and send your check again. Your other answers are kept.</p>
        </Header>
        <KycStepList state={state} editable={canEdit(state)} />
        <StickyActionBar>
          <ButtonLink href={next} size="lg">
            Fix and send again
          </ButtonLink>
        </StickyActionBar>
      </Frame>
    );
  }

  const started = kycSteps.some((s) => isStepDone(state, s.step));
  return (
    <Frame>
      {/* The one dark panel on the screen: what this is and why, with the three facts that matter. */}
      <BrandPanel className="rounded-[28px] shadow-[0_18px_40px_-20px_rgb(11_31_58/0.6)]">
        <section className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10 text-green-400 ring-1 ring-white/10">
              <Icon name="fingerprint" className="size-6" />
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-navy-100">
              <Icon name="clock" className="size-3.5 text-green-400" />
              About 3 min
            </span>
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-[-0.02em] text-white sm:text-[28px]">
            {started ? "Finish verifying your identity" : "Verify your identity"}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-navy-100">
            We check every investor before they can add money or invest. It keeps your account and your money safe.
          </p>
        </section>
      </BrandPanel>

      <section aria-labelledby="kyc-need" className="rounded-3xl bg-sand-50 p-4 sm:p-5">
        <h2 id="kyc-need" className="px-1 text-sm font-semibold text-ink-900">
          Before you start
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {(
            [
              ["document", "Your ID in hand", "Passport, national ID card or driving licence"],
              ["camera", "A camera", "You'll photograph your ID and your face. Easiest on a phone"],
            ] as const
          ).map(([icon, title, text]) => (
            <li key={title} className="flex items-start gap-3 rounded-2xl bg-white p-3.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                <Icon name={icon as IconName} className="size-[18px]" strokeWidth={1.8} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink-900">{title}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-500">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <KycStepList state={state} editable />

      <p className="flex items-start gap-2 px-1 text-[13px] leading-snug text-ink-500">
        <Icon name="lock" className="mt-0.5 size-4 shrink-0 text-ink-400" />
        Your details and photos are only used to check who you are.
      </p>

      <StickyActionBar>
        <ButtonLink href={next} size="lg" arrow>
          {started ? "Continue" : "Start verification"}
        </ButtonLink>
      </StickyActionBar>
    </Frame>
  );
}
