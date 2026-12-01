"use client";

import { useSearchParams } from "next/navigation";
import { useRememberKycProduct } from "@/hooks/account/useAccountScreens";

/**
 * Remembers the product the investor came from (`?product=` on the identity
 * check), so the identity check can send it and the approval links back to it.
 */
export function RememberKycProduct() {
  useRememberKycProduct(useSearchParams().get("product"));
  return null;
}
