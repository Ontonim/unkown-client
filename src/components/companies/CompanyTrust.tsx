import type { ReactNode } from "react";
import { currency } from "@/data/site";
import { formatBytes, initialsOf } from "@/lib/browse/format";
import { TRUST_CHECKS, addressText, legalStructureLabel, siteName, socialPages, trustSummary, webUrl } from "@/lib/browse/trust";
import { cn } from "@/lib/utils/cn";
import { formatCents } from "@/lib/utils/format";
import type { CompanyDetail } from "@/types/browse";
import { Icon } from "@/components/ui";

/**
 * The parts of a company page that answer "is this a real, checked company?":
 * what Unisonex verified, its legal identity, who runs it, and how to reach it.
 */

/** Each check as a tick or an empty circle, with what the check means. */
export function TrustChecks({ company }: { company: CompanyDetail }) {
  const summary = trustSummary(company);
  return (
    <section aria-labelledby="checks-title" className="overflow-hidden rounded-2xl border border-sand-200">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-sand-50 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-success-50 text-success-700" aria-hidden="true">
            <Icon name="shield" className="size-5" />
          </span>
          <div>
            <h2 id="checks-title" className="text-sm font-semibold text-ink-900">
              Checked by Unisonex
            </h2>
            <p className="text-xs text-ink-500">What our team checked before listing this company.</p>
          </div>
        </div>
        <span className="tabular rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink-900 ring-1 ring-sand-200">
          {summary.done} of {summary.total}
        </span>
      </header>
      <div className="flex gap-1 px-4 pt-3" aria-hidden="true">
        {TRUST_CHECKS.map((c) => (
          <span key={c.id} className={cn("h-1.5 flex-1 rounded-full", company.trustChecks.includes(c.id) ? "bg-success-500" : "bg-sand-200")} />
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-x-6 gap-y-3 p-4 sm:grid-cols-2">
        {TRUST_CHECKS.map((c) => {
          const done = company.trustChecks.includes(c.id);
          return (
            <li key={c.id} className="flex items-start gap-2.5">
              <span
                className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", done ? "bg-success-700 text-white" : "border border-sand-300 text-transparent")}
                aria-hidden="true"
              >
                <Icon name="check" className="size-3.5" />
              </span>
              <span className="min-w-0">
                <span className={cn("block text-sm font-medium", done ? "text-ink-900" : "text-ink-500")}>
                  {c.label}
                  <span className="sr-only">{done ? ": checked" : ": not checked yet"}</span>
                </span>
                <span className="block text-xs text-ink-500">{done ? c.detail : "Not checked yet."}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-sand-200 px-4 py-3 text-xs text-ink-500">
        These checks show the company is real and who runs it. They don&apos;t mean an investment is safe: you can still lose money.
      </p>
    </section>
  );
}

function FactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-ink-500">{label}</dt>
      <dd className="font-medium text-ink-900 sm:text-right">{children}</dd>
    </div>
  );
}

/** Legal identity and numbers, only the rows the company filled in. */
export function CompanyFacts({ company }: { company: CompanyDetail }) {
  const rows: { label: string; value: ReactNode }[] = [];
  const add = (label: string, value: ReactNode | null | undefined) => {
    if (value !== null && value !== undefined && value !== "") rows.push({ label, value });
  };
  add("Legal name", company.legalName);
  add("Legal structure", legalStructureLabel(company.legalStructure));
  add("Registration number", company.registrationNumber && <span className="tabular">{company.registrationNumber}</span>);
  add("Trade license", company.tradeLicenseNumber && <span className="tabular">{company.tradeLicenseNumber}</span>);
  add("Head office", addressText(company.address));
  add("Employees", company.employees === null ? null : <span className="tabular">{company.employees.toLocaleString(currency.locale)}</span>);
  add(
    "Last year's revenue",
    company.annualRevenueCents === null ? null : (
      <>
        <span className="tabular">{formatCents(company.annualRevenueCents, company.currency)}</span>
        <span className="block text-xs font-normal text-ink-500">As reported by the company</span>
      </>
    ),
  );
  add("Sells through", company.salesChannels.length ? company.salesChannels.join(", ") : null);
  add("Auditor", company.auditor);
  add("Bank", company.bankName);

  return (
    <div className="space-y-4">
      {rows.length > 0 && (
        <dl className="divide-y divide-sand-200 border-y border-sand-200 text-sm">
          {rows.map((r) => (
            <FactRow key={r.label} label={r.label}>
              {r.value}
            </FactRow>
          ))}
        </dl>
      )}
      {company.certifications.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold tracking-wide text-ink-500 uppercase">Certifications and awards</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {company.certifications.map((c) => (
              <li key={c} className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-800">
                <Icon name="sparkle" className="size-3.5" />
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The people who run the company. */
export function Leadership({ company }: { company: CompanyDetail }) {
  if (company.leaders.length === 0) return null;
  return (
    <section aria-labelledby="leaders-title" className="space-y-3">
      <h2 id="leaders-title" className="text-lg font-semibold text-ink-900">
        Leadership
      </h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {company.leaders.map((l, i) => (
          <li key={`${l.name}-${i}`} className="flex items-center gap-3 rounded-2xl border border-sand-200 p-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-sm font-semibold text-white" aria-hidden="true">
              {initialsOf(l.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-ink-900">{l.name}</span>
              <span className="block truncate text-sm text-ink-500">{l.role}</span>
            </span>
            {webUrl(l.linkedinUrl) && (
              <a
                href={webUrl(l.linkedinUrl)!}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-semibold text-navy-700 hover:bg-sand-100"
              >
                LinkedIn<span className="sr-only"> profile of {l.name} (opens in a new tab)</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ContactLink({ href, icon, children, external }: { href: string; icon: "globe" | "mail" | "phone"; children: ReactNode; external?: boolean }) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}
      className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-ink-900 transition-colors hover:bg-sand-100"
    >
      <Icon name={icon} className="size-4 shrink-0 text-ink-500" />
      <span className="min-w-0 truncate">{children}</span>
    </a>
  );
}

/** Website, email, phone and social pages: a real company can be reached. */
export function CompanyContact({ company }: { company: CompanyDetail }) {
  const socials = socialPages(company.socialLinks);
  const website = webUrl(company.website);
  if (!website && !company.contactEmail && !company.contactPhone && socials.length === 0) return null;
  return (
    <section aria-labelledby="contact-title" className="rounded-2xl border border-sand-200 p-2">
      <h2 id="contact-title" className="px-3 pt-2 pb-1 text-sm font-semibold text-ink-900">
        Contact and links
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2">
        {website && (
          <ContactLink href={website} icon="globe" external>
            {siteName(website)}
          </ContactLink>
        )}
        {company.contactEmail && (
          <ContactLink href={`mailto:${company.contactEmail}`} icon="mail">
            {company.contactEmail}
          </ContactLink>
        )}
        {company.contactPhone && (
          <ContactLink href={`tel:${company.contactPhone.replace(/[^\d+]/g, "")}`} icon="phone">
            <span className="tabular">{company.contactPhone}</span>
          </ContactLink>
        )}
      </div>
      {socials.length > 0 && (
        <ul className="flex flex-wrap gap-2 px-3 pt-1 pb-2">
          {socials.map((s) => (
            <li key={s.network}>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex min-h-9 items-center rounded-full border border-sand-300 px-3 text-xs font-semibold text-ink-700 hover:border-navy-700 hover:text-ink-900"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The papers the company shared, by name and size. */
export function CompanyDocuments({ company }: { company: CompanyDetail }) {
  if (company.documents.length === 0) return null;
  return (
    <section aria-labelledby="docs-title" className="space-y-3">
      <h2 id="docs-title" className="text-lg font-semibold text-ink-900">
        Documents
      </h2>
      <ul className="divide-y divide-sand-200 rounded-2xl border border-sand-200">
        {company.documents.map((d) => (
          <li key={d.id} className="flex items-center gap-3 px-4 py-3 text-sm">
            <Icon name="document" className="size-5 shrink-0 text-ink-500" />
            <span className="min-w-0 flex-1 truncate font-medium text-ink-900">{d.title}</span>
            <span className="tabular shrink-0 text-xs text-ink-500">
              {d.type.toUpperCase()} · {formatBytes(d.sizeBytes)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
