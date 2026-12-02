import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

export function TextLink({
  href,
  children,
  className,
  tone = "dark",
}: {
  href: string;
  children: ReactNode;
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex min-h-6 items-center gap-1.5 border-b pb-0.5 text-sm font-medium transition-colors",
        tone === "dark"
          ? "border-ink-900/20 text-ink-900 hover:border-ink-900"
          : "border-white/30 text-white hover:border-white",
        className,
      )}
    >
      {children}
      <Icon name="arrowRight" className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
    </Link>
  );
}
