import type { ReactNode } from "react";
import { brand, hasLicenceDetails } from "@/data/site";
import { Eyebrow, RiseWords, wordCount } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * Split-screen frame for sign-in and registration.
 * Left: a dark brand panel (desktop only) that continues the dark header.
 * Right: the form on the cream canvas, with no card around it.
 */
export function AuthShell({
  eyebrow,
  title,
  accent,
  panel,
  children,
  wide = false,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  panel: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <section className="grid min-h-[calc(100dvh-4rem)] grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden flex-col bg-navy-950 px-10 pt-16 pb-10 text-navy-200 lg:flex xl:px-16">
        <Eyebrow tone="light" className="animate-fade-in">
          {eyebrow}
        </Eyebrow>
        {/* The form owns the page <h1>; this panel is hidden on mobile. */}
        <p className="display mt-6 text-4xl text-white xl:text-5xl">
          <RiseWords text={title} />{" "}
          <span className="text-green-400">
            <RiseWords text={accent} start={wordCount(title)} />
          </span>
        </p>

        <div className="mt-12 animate-fade-in [animation-delay:400ms]">{panel}</div>

        <p className="label-mono mt-auto pt-12 text-navy-300">
          {hasLicenceDetails ? `${brand.legalName} · ${brand.regulator} · ${brand.licence}` : brand.legalName}
        </p>
      </aside>

      <div className="flex items-start justify-center px-4 py-12 sm:px-6 sm:py-16 lg:items-center lg:px-12">
        <div className={cn("w-full animate-fade-in [animation-delay:150ms]", wide ? "max-w-xl" : "max-w-md")}>
          {children}
        </div>
      </div>
    </section>
  );
}
