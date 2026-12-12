import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { countryName } from "@/lib/api/mappers";
import { firstOpenStep, kycSteps, pathFor, readyToSubmit, stepPath } from "@/lib/kyc/steps";
import { formatPlainDate } from "@/lib/utils/format";
import type { KycDocumentType, KycState, KycStep } from "@/types/kyc";
import { Icon, StickyActionBar } from "@/components/ui";
import { TaskLayout } from "@/components/app-shell/PageLayout";
import { KycStepsAside } from "./KycStepsAside";
import { stepLook } from "./KycStepList";
import { SubmitKycButton } from "./SubmitKycButton";

const documentNames: Record<KycDocumentType, string> = {
  passport: "Passport",
  national_id: "National ID card",
  driving_licence: "Driving licence",
};

/** One saved step as a card: its icon and name, the answers, and "Edit". */
function StepCard({ step, children }: { step: KycStep; children: ReactNode }) {
  const title = kycSteps.find((s) => s.step === step)?.title ?? "";
  return (
    <section aria-label={title} className="rounded-3xl border border-sand-200 bg-white">
      <div className="flex items-center gap-3 border-b border-sand-100 px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-800">
          <Icon name={stepLook[step].icon} className="size-4" strokeWidth={1.9} />
        </span>
        <h2 className="min-w-0 flex-1 text-sm font-semibold text-ink-900">{title}</h2>
        <Link
          href={stepPath(step)}
          className="inline-flex h-8 items-center rounded-full px-3 text-[13px] font-semibold text-navy-700 transition-colors hover:bg-navy-50"
        >
          Edit<span className="sr-only"> {title.toLowerCase()}</span>
        </Link>
      </div>
      <dl className="divide-y divide-sand-100 px-4">{children}</dl>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-[13px] text-ink-500">{label}</dt>
      <dd className="min-w-0 text-right text-sm font-medium break-words text-ink-900">{children}</dd>
    </div>
  );
}

function Uploaded() {
  return (
    <span className="inline-flex items-center gap-1 text-success-700">
      <Icon name="check" className="size-3.5" strokeWidth={2.6} />
      Uploaded
    </span>
  );
}

/** Check your answers, then send. Reached only when all four steps are saved. */
export function KycReview({ state }: { state: KycState }) {
  if (!readyToSubmit(state)) redirect(pathFor(firstOpenStep(state)));
  const { personal, address, document } = state;

  return (
    <>
      <Link
        href={stepPath("selfie")}
        aria-label="Back to a photo of you"
        className="-ml-1 flex size-11 items-center justify-center rounded-full border border-sand-200 bg-white text-ink-700 transition-colors hover:border-navy-300 hover:text-ink-900"
      >
        <Icon name="arrowRight" className="size-[18px] rotate-180" />
      </Link>
      <TaskLayout className="mt-5" aside={<KycStepsAside current="review" />}>
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-green-400 text-navy-950 shadow-[0_8px_18px_-8px_rgb(16_163_127/0.6)]">
            <Icon name="check" className="size-6" strokeWidth={2.4} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">Check your answers</h1>
            <p className="mt-1 text-[15px] text-ink-500">All four steps are done. Make sure everything matches your ID.</p>
          </div>
        </div>

        <div className="mt-7 space-y-3">
          <StepCard step="personal">
            <Row label="Full name">{personal?.fullName}</Row>
            <Row label="Date of birth">{personal && formatPlainDate(personal.dateOfBirth)}</Row>
            <Row label="Nationality">{personal && countryName(personal.nationality)}</Row>
          </StepCard>
          <StepCard step="address">
            <Row label="Address">
              {address && (
                <>
                  {address.line1}
                  {address.line2 && <>, {address.line2}</>}
                  <br />
                  {address.city}, {address.postcode}
                  <br />
                  {countryName(address.country)}
                </>
              )}
            </Row>
          </StepCard>
          <StepCard step="document">
            <Row label={document ? documentNames[document.type] : "ID"}>
              <Uploaded />
            </Row>
          </StepCard>
          <StepCard step="selfie">
            <Row label="Photo of you">
              <Uploaded />
            </Row>
          </StepCard>
        </div>

        <p className="mt-6 flex items-start gap-2 rounded-2xl bg-sand-50 px-4 py-3 text-[13px] leading-snug text-ink-700">
          <Icon name="shield" className="mt-0.5 size-4 shrink-0 text-navy-700" />
          By sending, you confirm these details are true and belong to you. We usually reply within a day.
        </p>

        <StickyActionBar>
          <SubmitKycButton />
        </StickyActionBar>
      </TaskLayout>
    </>
  );
}
