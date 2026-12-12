"use server";

import { universalApi } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { invalid } from "@/lib/api/errors";
import { availability } from "@/lib/api/schemas/availability";
import type { ActionResult, Availability } from "@/types/shared";
import type { CompanyApplicationInput, CompanyApplicationResponse } from "@/types/company";
import { isCountryCode, isEmail, isFilled, isWebsite, toE164 } from "@/lib/utils/validation";

/** Company application from /companies/apply: API endpoint 15, POST /companies/applications. */

const sectors = ["agriculture", "education", "energy", "healthcare", "logistics", "manufacturing", "technology", "other"];
const revenueBands = ["under_1m", "1m_5m", "5m_20m", "over_20m"];
const raiseBands = ["250k_1m", "1m_3m", "3m_5m", "over_5m"];

/** Asked while the form is typed: POST /companies/applications/availability. */
export async function checkCompanyAvailability(field: "email" | "website", value: string): Promise<ActionResult<Availability>> {
  const valid = field === "email" ? isEmail(value) : field === "website" && isWebsite(value);
  if (!valid) return { ok: false, error: invalid({}) };
  const clean = field === "email" ? value.trim().toLowerCase() : value.trim();

  const res = checked(
    await universalApi({ endpoint: "/companies/applications/availability", method: "POST", data: { [field]: clean } }),
    availability,
    "POST /companies/applications/availability",
  );
  return res.ok ? { ok: true, data: res.data } : { ok: false, error: res.error };
}

export async function submitCompanyApplication(
  input: CompanyApplicationInput,
): Promise<ActionResult<CompanyApplicationResponse>> {
  const c = input?.company;
  const p = input?.contact;
  const phone = toE164(p?.phone);
  const website = isFilled(c?.website) ? c.website.trim() : null;

  const fields: Record<string, string> = {};
  if (!isFilled(c?.name)) fields["company.name"] = "Enter the registered company name.";
  if (!isCountryCode(c?.country)) fields["company.country"] = "Choose the country of registration.";
  if (!isFilled(c?.registrationNumber)) fields["company.registrationNumber"] = "Enter the company registration number.";
  if (website && !isWebsite(website)) fields["company.website"] = "Enter the full website address, starting with https://";
  if (!sectors.includes(c?.sector)) fields["company.sector"] = "Choose a sector.";
  if (!revenueBands.includes(c?.annualRevenueBand)) fields["company.annualRevenueBand"] = "Choose the annual revenue.";
  if (!raiseBands.includes(c?.raiseBand)) fields["company.raiseBand"] = "Choose how much you want to raise.";
  if (!isFilled(p?.fullName)) fields["contact.fullName"] = "Enter your full name.";
  if (!isFilled(p?.jobTitle)) fields["contact.jobTitle"] = "Enter your job title.";
  if (!isEmail(p?.email)) fields["contact.email"] = "That email address doesn't look right.";
  if (!phone) fields["contact.phone"] = "Enter your phone number with the country code, e.g. +254 712 345678.";
  if (input?.confirmedAuthorised !== true || input?.acceptedTerms !== true) fields.acceptedTerms = "Please confirm both statements to continue.";
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };

  const body: CompanyApplicationInput = {
    company: { ...c, name: c.name.trim(), registrationNumber: c.registrationNumber.trim(), website },
    contact: { fullName: p.fullName.trim(), jobTitle: p.jobTitle.trim(), email: p.email.trim().toLowerCase(), phone: phone! },
    confirmedAuthorised: true,
    acceptedTerms: true,
    ...(input.captchaToken ? { captchaToken: input.captchaToken } : {}),
  };

  const res = await universalApi<CompanyApplicationResponse>({
    endpoint: "/companies/applications",
    method: "POST",
    data: body,
  });
  return res.ok ? { ok: true, data: res.data } : { ok: false, error: res.error };
}
