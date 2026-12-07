import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

type Variant = "primary" | "secondary" | "accent" | "ghost" | "light";

const variants: Record<Variant, string> = {
  primary: "bg-navy-900 text-white hover:bg-navy-700",
  secondary: "border border-ink-900/20 text-ink-900 hover:border-ink-900 hover:bg-ink-900/[0.03]",
  accent: "bg-green-400 text-navy-950 hover:bg-green-300",
  ghost: "text-ink-900 hover:bg-ink-900/[0.04]",
  light: "border border-white/25 text-white hover:border-white/60 hover:bg-white/[0.06]",
};

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  arrow = false,
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  arrow?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors duration-300 ease-luxe",
        size === "lg" && "h-12 px-6 text-[15px]",
        size === "md" && "h-11 px-5 text-sm",
        size === "sm" && "h-11 px-4 text-[13px]",
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
      {arrow && (
        <Icon
          name="arrowRight"
          className="size-4 transition-transform duration-300 ease-luxe group-hover:translate-x-0.5"
        />
      )}
    </Link>
  );
}
