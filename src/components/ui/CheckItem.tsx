import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

export function CheckItem({ children, tone = "navy" }: { children: ReactNode; tone?: "navy" | "success" | "light" }) {
  return (
    <li className="flex items-start gap-3">
      <Icon
        name="check"
        className={cn(
          "mt-[0.2rem] size-4 shrink-0",
          tone === "navy" && "text-ink-900",
          tone === "success" && "text-success-700",
          tone === "light" && "text-green-400",
        )}
        strokeWidth={2}
      />
      <span>{children}</span>
    </li>
  );
}
