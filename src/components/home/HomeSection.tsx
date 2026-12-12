import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui";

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
      <div className="flex items-center justify-between gap-4">
        <h2 id={id} className="text-[17px] font-semibold tracking-[-0.015em] text-ink-900 lg:text-lg">
          {title}
          {subtitle && <span className="ml-2 text-sm font-normal text-ink-400">{subtitle}</span>}
        </h2>
        {href && (
          <Link
            href={href}
            className="group -mr-1 inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-full px-1 text-[13px] font-semibold text-navy-700 transition-colors hover:text-navy-900"
          >
            {linkLabel}
            <Icon name="chevronRight" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
