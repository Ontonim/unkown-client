"use client";

import { submitCompanyApplication } from "@/actions/public/companies";
import { useServerAction } from "@/hooks/shared/useServerAction";

/** Company application for /companies/apply: POST /companies/applications. */
export function useCompanyApplication() {
  const { run, pending } = useServerAction(submitCompanyApplication);
  return { submit: run, pending };
}
