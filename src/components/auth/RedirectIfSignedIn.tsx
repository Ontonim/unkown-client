import { redirect } from "next/navigation";
import { getViewer } from "@/lib/api/investor-data";
import { APP_HOME } from "@/lib/navigation/app";

/**
 * On Sign in and Open an account: someone already signed in goes straight to
 * the app (or the page they were sent here from) instead of seeing a form they
 * don't need. Asks the API, not just the cookie, so a revoked session can't
 * bounce between here and /app. Renders nothing.
 */
export async function RedirectIfSignedIn({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await getViewer();
  if (viewer.state !== "signed_in") return null;
  const raw = (await searchParams)?.redirect;
  const wanted = Array.isArray(raw) ? raw[0] : raw;
  // Same-site app paths only, so the link can't send anyone to another website.
  const safe = wanted && wanted.startsWith("/app") && !wanted.startsWith("//") ? wanted : APP_HOME;
  redirect(safe);
}
