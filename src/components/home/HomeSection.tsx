import Link from "next/link";
import type { ReactNode } from "react";

/** A Home section: a plain heading, an optional note, and "See all" when there is more. */
export function HomeSection({
  id,
  title,
  subtitle,
  href,
  linkLabel = "See all",
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={id} className="text-lg font-semibold tracking-[-0.01em] text-ink-900">
          {title}
          {subtitle && <span className="ml-2 text-sm font-normal text-ink-400">{subtitle}</span>}
        </h2>
        {href && (
          <Link href={href} className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-pine-700 underline-offset-4 hover:underline">
            {linkLabel}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
