import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";

export function Container({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-[84rem] px-4 sm:px-6 lg:px-10", className)} {...props} />;
}
