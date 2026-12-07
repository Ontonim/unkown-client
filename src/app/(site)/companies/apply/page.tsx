import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { CompanyApplyForm } from "@/components/companies/CompanyApplyForm";

export const metadata: Metadata = {
  title: "Apply to raise",
  description: "Apply to raise capital from Unisonex's investors. Review takes three to six weeks.",
};

const next = [
  ["We reply in two days", "An analyst emails you a secure link to upload your documents."],
  ["Five-stage review", "Documents, KYB, financials, legal and an independent committee vote."],
  ["Your round goes live", "We raise from our investors and invest in your business in one transfer."],
];

export default function CompanyApplyPage() {
  return (
    <AuthShell
      eyebrow="For companies"
      title="Raise from investors"
      accent="through one partner."
      wide
      panel={
        <div className="max-w-md">
          <ol className="border-t border-white/10">
            {next.map(([title, body], i) => (
              <li key={title} className="grid grid-cols-[2.5rem_1fr] border-b border-white/10 py-5">
                <span className="label-mono pt-1 text-green-400 tabular">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="block font-medium text-white">{title}</span>
                  <span className="mt-1 block text-sm text-navy-200">{body}</span>
                </span>
              </li>
            ))}
          </ol>
          <dl className="mt-8 grid grid-cols-2 gap-6">
            <div>
              <dt className="label-mono text-navy-300">Review time</dt>
              <dd className="display mt-2 text-4xl text-white">3–6 wks</dd>
            </div>
            <div>
              <dt className="label-mono text-navy-300">Raise size</dt>
              <dd className="display mt-2 text-4xl text-green-400">$250K+</dd>
            </div>
          </dl>
        </div>
      }
    >
      <CompanyApplyForm />
    </AuthShell>
  );
}
