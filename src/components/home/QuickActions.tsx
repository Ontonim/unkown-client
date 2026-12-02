import Link from "next/link";
import { Icon, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

type Action = { label: string; href: string; icon: IconName; primary?: boolean };

/** The four money tasks people do most, as round buttons like a banking app. Everything else lives in the nav. */
const actions: Action[] = [
  { label: "Add money", href: "/app/wallet/deposit", icon: "plus", primary: true },
  { label: "Invest", href: "/app/explore", icon: "compass" },
  { label: "Withdraw", href: "/app/wallet/withdraw", icon: "arrowDown" },
  { label: "History", href: "/app/wallet/history", icon: "clock" },
];

export function QuickActions() {
  return (
    <nav aria-label="Quick actions">
      <ul className="flex justify-between gap-2 sm:justify-start sm:gap-8">
        {actions.map((a) => (
          <li key={a.href}>
            <Link href={a.href} className="group flex w-[72px] flex-col items-center gap-1.5 text-center">
              <span
                className={cn(
                  "flex size-14 items-center justify-center rounded-full transition-[background-color,transform] duration-150 group-active:scale-90",
                  a.primary ? "bg-lime-400 text-pine-950 group-hover:bg-lime-300" : "bg-sand-100 text-ink-900 group-hover:bg-pine-100",
                )}
              >
                <Icon name={a.icon} className="size-[22px]" strokeWidth={1.7} />
              </span>
              <span className="text-[13px] text-ink-700 group-hover:text-ink-900">{a.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
