import { Suspense, type ReactNode } from "react";
import { SiteHeader, SiteHeaderWithPath } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { readSession } from "@/lib/api/cookies";
import { RevealObserver } from "@/components/layout/Motion";

/**
 * The public site's frame: header, main and footer. Used by the (site) layout
 * and by the 404 page, which sits outside every route group.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      {/* The active-link highlight reads the pathname, which needs a Suspense boundary under Cache Components. */}
      <Suspense fallback={<SiteHeader pathname={null} signedIn={false} />}>
        <SiteHeaderLoader />
      </Suspense>
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <RevealObserver />
    </>
  );
}

/**
 * Whether someone is signed in, from the session cookie alone (no API call):
 * enough to swap "Sign in / Open an account" for "My account". If the cookie
 * is stale, /app sends them to sign in as usual.
 */
async function SiteHeaderLoader() {
  const signedIn = (await readSession()) !== null;
  return <SiteHeaderWithPath signedIn={signedIn} />;
}
