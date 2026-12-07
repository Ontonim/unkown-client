import Link from "next/link";
import { Icon, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

type Action = { label: string; href: string; icon: IconName; primary?: boolean };

/**
 * The four money tasks people do most, as round buttons like a banking app on phones.
 * On desktop they become a row of labelled pill buttons, so they read as actions
 * instead of small circles lost under the wide panel. Everything else lives in the nav.
 */
const actions: Action[] = [
  { label: "Add money", href: "/app/wallet/deposit", icon: "plus", primary: true },
  { label: "Invest", href: "/app/explore", icon: "compass" },
  { label: "Withdraw", href: "/app/wallet/withdraw", icon: "arrowDown" },
  { label: "History", href: "/app/wallet/history", icon: "clock" },
];

export function QuickActions() {
  return (
    <nav aria-label="Quick actions">
      <ul className="flex justify-between gap-2 sm:justify-start sm:gap-8 lg:gap-3">
        {actions.map((a) => (
          <li key={a.href}>
            <Link href={a.href} className="group flex w-[72px] flex-col items-center gap-1.5 text-center lg:w-auto lg:flex-row lg:gap-3 lg:rounded-full lg:border lg:border-sand-200 lg:py-1.5 lg:pr-5 lg:pl-1.5 lg:transition-colors lg:hover:border-navy-300">
              <span
                className={cn(
                  "flex size-14 items-center justify-center rounded-full lg:size-10 transition-[background-color,transform] duration-150 group-active:scale-90",
                  a.primary ? "bg-green-400 text-navy-950 group-hover:bg-green-300" : "bg-sand-100 text-ink-900 group-hover:bg-navy-100",
                )}
              >
                <Icon name={a.icon} className="size-[22px] lg:size-5" strokeWidth={1.7} />
              </span>
              <span className="text-[13px] text-ink-700 group-hover:text-ink-900 lg:text-sm lg:font-medium lg:text-ink-900">{a.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
