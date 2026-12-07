"use client";

import { useStatementDownload } from "@/hooks/account/useAccountScreens";
import { statementLabel } from "@/lib/account/account";
import type { Statement } from "@/types/account";
import { EmptyState, FormError, Icon } from "@/components/ui";

/**
 * Statements (endpoints 54 and 55): one row per month or year, each with
 * Download, which asks for a short-lived link and opens the PDF.
 */
export function StatementList({ statements }: { statements: Statement[] }) {
  const { busyId, error, download } = useStatementDownload();

  if (statements.length === 0) {
    return (
      <EmptyState icon="document" title="No statements yet" className="rounded-2xl border border-sand-200">
        Your first statement is ready at the start of the month after your first investment.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-4">
      {error && <FormError>{error}</FormError>}
      <ul className="divide-y divide-sand-200 overflow-hidden rounded-2xl border border-sand-200">
        {statements.map((s) => (
          <li key={s.id} className="flex min-h-14 items-center gap-3 px-4 py-2">
            <Icon name="document" className="size-5 shrink-0 text-ink-500" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium text-ink-900">{statementLabel(s)}</span>
              <span className="block text-xs text-ink-500">{s.kind === "yearly" ? "Yearly statement, for your tax return" : "Monthly statement"} · PDF</span>
            </span>
            <button
              type="button"
              onClick={() => void download(s.id)}
              disabled={busyId !== null}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-navy-700 hover:bg-navy-50 disabled:opacity-70"
            >
              <Icon name="arrowDown" className="size-4" />
              {busyId === s.id ? "Opening…" : "Download"}
              <span className="sr-only"> {statementLabel(s)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
