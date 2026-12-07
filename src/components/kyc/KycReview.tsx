import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { countryName } from "@/lib/api/mappers";
import { firstOpenStep, pathFor, readyToSubmit, stepPath } from "@/lib/kyc/steps";
import { formatPlainDate } from "@/lib/utils/format";
import type { KycDocumentType, KycState, KycStep } from "@/types/kyc";
import { StickyActionBar } from "@/components/ui";
import { TaskLayout } from "@/components/app-shell/PageLayout";
import { KycStepsAside } from "./KycStepsAside";
import { SubmitKycButton } from "./SubmitKycButton";

const documentNames: Record<KycDocumentType, string> = {
  passport: "Passport",
  national_id: "National ID card",
  driving_licence: "Driving licence",
};

function Section({ title, step, children }: { title: string; step: KycStep; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-4">
      <div className="min-w-0">
        <dt className="text-xs font-medium text-ink-500">{title}</dt>
        <dd className="mt-1 text-sm break-words text-ink-900">{children}</dd>
      </div>
      <Link href={stepPath(step)} className="shrink-0 text-sm font-semibold text-navy-700 underline underline-offset-4">
        Change<span className="sr-only"> {title.toLowerCase()}</span>
      </Link>
    </div>
  );
}

/** Check your answers, then send. Reached only when all four steps are saved. */
export function KycReview({ state }: { state: KycState }) {
  if (!readyToSubmit(state)) redirect(pathFor(firstOpenStep(state)));
  const { personal, address, document } = state;

  return (
    <TaskLayout aside={<KycStepsAside current="review" />}>
      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">Check your answers</h1>
      <p className="mt-1.5 text-[15px] text-ink-500">Make sure everything matches your ID before you send it.</p>

      <dl className="mt-6 divide-y divide-sand-200 rounded-2xl border border-sand-200">
        <Section title="Full name" step="personal">{personal?.fullName}</Section>
        <Section title="Date of birth" step="personal">{personal && formatPlainDate(personal.dateOfBirth)}</Section>
        <Section title="Nationality" step="personal">{personal && countryName(personal.nationality)}</Section>
        <Section title="Address" step="address">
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
        </Section>
        <Section title="ID" step="document">{document && `${documentNames[document.type]}, uploaded`}</Section>
        <Section title="Photo of you" step="selfie">Uploaded</Section>
      </dl>

      <p className="mt-6 text-sm text-ink-500">By sending, you confirm these details are true and belong to you.</p>

      <StickyActionBar>
        <SubmitKycButton />
      </StickyActionBar>
    </TaskLayout>
  );
}
