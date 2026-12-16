import Link from "next/link";
import type { ReactNode } from "react";
import { brand } from "@/data/site";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import { HELP_PATH } from "@/lib/navigation/app";
import { Icon, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { BackLink } from "./BackLink";

/*
 * One frame for every app screen on desktop. AppPage sets the width (the same
 * as the top bar's); the back link and the h1 always sit at its left edge.
 * Hubs (Home, Explore, Wallet…) fill the frame. Task and settings screens use
 * TaskLayout: a 40rem main column on the left and, from lg, a sticky side
 * column with what helps the task (the product, the steps, how it works).
 * Phones show the main column only.
 */

/** Back link, h1 and an optional line under it, at the frame's left edge. */
export function PageHeader({
  back,
  title,
  intro,
  className,
}: {
  back?: { href: string; label?: string };
  title: ReactNode;
  intro?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {back && <BackLink fallback={back.href} label={back.label} />}
      <h1 className={cn("text-2xl font-semibold tracking-[-0.02em] text-ink-900", back && "mt-2")}>{title}</h1>
      {intro && <p className="mt-1.5 max-w-[40rem] text-[15px] text-ink-500">{intro}</p>}
    </div>
  );
}

/** The main column (40rem) and, from lg, a sticky side column beside it. */
export function TaskLayout({ aside, children, className }: { aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("lg:grid lg:grid-cols-[minmax(0,40rem)_minmax(0,1fr)] lg:items-start lg:gap-12", className)}>
      <div className="min-w-0">{children}</div>
      {aside && <aside className="hidden space-y-4 lg:sticky lg:top-[6.5rem] lg:block">{aside}</aside>}
    </div>
  );
}

/** A card in the side column. */
export function AsideCard({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-sand-200 bg-white p-5", className)}>
      <h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Short points with an icon each: how a task works, in the side column. */
export function HelpPoints({ points }: { points: Array<{ icon: IconName; text: ReactNode }> }) {
  return (
    <ul className="space-y-3">
      {points.map((p, i) => (
        <li key={i} className="flex items-start gap-3 text-sm text-ink-700">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
            <Icon name={p.icon} className="size-4" />
          </span>
          <span className="pt-1.5">{p.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** "Questions? support@…", under the help points. */
export function SupportLine() {
  return (
    <p className="mt-4 border-t border-sand-200 pt-4 text-sm text-ink-500">
      Questions?{" "}
      <a href={`mailto:${brand.supportEmail}`} className="font-medium text-navy-700 underline underline-offset-4 hover:text-navy-900">
        {brand.supportEmail}
      </a>
    </p>
  );
}

const ACCOUNT_LINKS: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/app/account", label: "Overview", icon: "user" },
  { href: IDENTITY_PATH, label: "Identity check", icon: "fingerprint" },
  { href: "/app/account/security", label: "Security", icon: "shield" },
  { href: "/app/account/statements", label: "Statements", icon: "document" },
  { href: "/app/account/notifications", label: "Notifications", icon: "bell" },
  { href: HELP_PATH, label: "Help and guides", icon: "quote" },
];

/** The account's screens, in the side column of each, with the current one marked. */
export function AccountNav({ current }: { current: string }) {
  return (
    <nav aria-label="Account" className="rounded-2xl border border-sand-200 bg-white p-2">
      <ul>
        {ACCOUNT_LINKS.map((l) => {
          const on = l.href === current;
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                  on ? "bg-navy-50 text-navy-900" : "text-ink-700 hover:bg-sand-50 hover:text-ink-900",
                )}
              >
                <Icon name={l.icon} className={cn("size-4", on ? "text-navy-700" : "text-ink-400")} />
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
