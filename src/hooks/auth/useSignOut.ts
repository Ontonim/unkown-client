"use client";

import { signOut as signOutAction } from "@/actions/auth/login";
import { useServerAction } from "@/hooks/shared/useServerAction";

/** Sign-out for the app: POST /auth/logout, then the local session cookie is cleared. */
export function useSignOut() {
  const { run, pending } = useServerAction(signOutAction);
  return { signOut: run, pending };
}
