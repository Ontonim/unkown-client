import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Eyebrow } from "./Eyebrow";

export function SectionHeading({
  eyebrow,
  title,
  accent,
  body,
  align = "left",
  id,
  as: Tag = "h2",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  accent?: ReactNode;
  body?: ReactNode;
  align?: "left" | "center";
  id?: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={cn("reveal max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && <Eyebrow className={align === "center" ? "justify-center" : undefined}>{eyebrow}</Eyebrow>}
      <Tag
        id={id}
        className={cn(
          "display text-ink-900",
          eyebrow && "mt-5",
          Tag === "h1" ? "text-[2.6rem] sm:text-6xl lg:text-7xl" : "text-[2.15rem] sm:text-5xl lg:text-[3.5rem]",
        )}
      >
        {title}
        {accent && (
          <>
            {" "}
            <span className="text-green-600">{accent}</span>
          </>
        )}
      </Tag>
      {body && <p className="mt-6 max-w-2xl text-base leading-relaxed text-pretty text-ink-500 sm:text-lg">{body}</p>}
    </div>
  );
}
