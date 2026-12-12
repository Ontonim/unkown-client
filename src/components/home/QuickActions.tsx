import Link from "next/link";
import { Icon, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

type Action = { label: string; href: string; icon: IconName; primary?: boolean };

/**
 * The four money tasks people do most. On phones they sit in one white card
 * as four equal tiles, like a banking app; on desktop they become a row of
 * labelled pill buttons, so they read as actions under the wide panel.
 * Everything else lives in the nav.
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
      <ul
        className={cn(
          "grid grid-cols-4 gap-1 rounded-3xl border border-sand-200 bg-white p-2 shadow-[0_8px_24px_-16px_rgb(11_31_58/0.25)]",
          "lg:flex lg:gap-3 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none",
        )}
      >
        {actions.map((a) => (
          <li key={a.href}>
            <Link
              href={a.href}
              className={cn(
                "group flex flex-col items-center gap-2 rounded-2xl py-2.5 text-center transition-colors hover:bg-sand-50",
                "lg:flex-row lg:gap-3 lg:rounded-full lg:border lg:border-sand-200 lg:py-1.5 lg:pr-5 lg:pl-1.5 lg:hover:border-navy-300 lg:hover:bg-transparent",
              )}
            >
              <span
                className={cn(
                  "flex size-12 items-center justify-center rounded-2xl transition-[background-color,transform] duration-150 group-active:scale-90 lg:size-10 lg:rounded-full",
                  a.primary ? "bg-green-400 text-navy-950 group-hover:bg-green-300" : "bg-navy-50 text-navy-800 group-hover:bg-navy-100",
                )}
              >
                <Icon name={a.icon} className="size-[22px] lg:size-5" strokeWidth={1.8} />
              </span>
              <span className="text-xs font-medium text-ink-700 group-hover:text-ink-900 lg:text-sm lg:text-ink-900">{a.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
