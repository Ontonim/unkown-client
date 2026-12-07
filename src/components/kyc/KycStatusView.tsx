import type { ReactNode } from "react";
import { IDENTITY_PATH, canEdit, firstOpenStep, isStepDone, isTakingLong, kycSteps, pathFor } from "@/lib/kyc/steps";
import { formatShortDate } from "@/lib/utils/format";
import type { KycState } from "@/types/kyc";
import { ButtonLink, Icon, StickyActionBar, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { BackLink } from "@/components/app-shell/BackLink";
import { AccountNav, TaskLayout } from "@/components/app-shell/PageLayout";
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
          "flex size-12 items-center justify-center rounded-xl",
          tone === "good" && "bg-success-50 text-success-700",
          tone === "bad" && "bg-danger-50 text-danger-700",
          tone === "neutral" && "border border-sand-200 text-ink-900",
        )}
      >
        <Icon name={icon} className="size-6" />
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
      <Header icon="fingerprint" tone="neutral" title="Verify your identity">
        <p>We check every investor before they can add money or invest. It keeps your account and your money safe.</p>
      </Header>
      <ul className="space-y-3 text-sm text-ink-700">
        {[
          ["clock", "It takes about 3 minutes"],
          ["document", "Have your passport, national ID card or driving licence ready"],
          ["camera", "You'll take photos of your ID and your face with your camera. It's easiest on a phone"],
        ].map(([icon, text]) => (
          <li key={text} className="flex items-start gap-3">
            <Icon name={icon as IconName} className="mt-0.5 size-5 shrink-0 text-ink-900" />
            {text}
          </li>
        ))}
      </ul>
      <KycStepList state={state} editable />
      <StickyActionBar>
        <ButtonLink href={next} size="lg">
          {started ? "Continue" : "Start"}
        </ButtonLink>
      </StickyActionBar>
    </Frame>
  );
}
