import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

/** Line icon in a hairline square. Deliberately quiet. */
export function IconTile({ name, className }: { name: ComponentProps<typeof Icon>["name"]; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg border border-sand-300 text-ink-900",
        className,
      )}
    >
      <Icon name={name} className="size-5" strokeWidth={1.4} />
    </span>
  );
}
