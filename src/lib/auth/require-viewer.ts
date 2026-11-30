import { redirect } from "next/navigation";
import { getViewer, type Viewer } from "@/lib/api/investor-data";
import { signInPathFor } from "@/lib/navigation/app";

/**
 * The check every /app screen runs before it reads any data. proxy.ts already
 * turned away visitors with no session cookie; this catches a cookie the API
 * no longer accepts (expired or signed out elsewhere) and sends them to sign
 * in, back to the same screen afterwards.
 */
export async function requireViewer(pathname: string): Promise<Exclude<Viewer, { state: "signed_out" }>> {
  const viewer = await getViewer();
  if (viewer.state === "signed_out") redirect(signInPathFor(pathname));
  return viewer;
}
