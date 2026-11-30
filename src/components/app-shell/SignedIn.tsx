import type { ReactNode } from "react";
import { requireViewer } from "@/lib/auth/require-viewer";
import type { User } from "@/types/auth";
import { ErrorState } from "@/components/ui";

/**
 * Renders its children for the signed-in investor. A visitor whose session
 * has ended goes to sign in; if the account can't be loaded, the screen says
 * so with "Try again" instead of showing anything made up.
 */
export async function SignedIn({ path, children }: { path: string; children: (user: User) => ReactNode }) {
  const viewer = await requireViewer(path);
  if (viewer.state === "unavailable") {
    return <ErrorState title="We can't load your account" message={viewer.error.message} />;
  }
  return children(viewer.user);
}
