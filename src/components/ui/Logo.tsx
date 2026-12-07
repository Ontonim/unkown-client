import Image from "next/image";
import { cn } from "@/lib/utils/cn";
import { brand } from "@/data/site";

/**
 * The Unisonex horizontal logo, straight from the brand kit files in
 * /public/logos. Never retype the name next to the Monogram: always use this.
 * Header size is 40px tall on desktop and 32px on phones (brand rule), so the
 * default is `h-8 sm:h-10`. `tone="light"` is the white version for navy or
 * dark backgrounds.
 */
export function Logo({
  tone = "dark",
  className,
  priority = false,
}: {
  tone?: "dark" | "light";
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={tone === "light" ? "/logos/logo-horizontal-white.svg" : "/logos/logo-horizontal.svg"}
      alt={brand.name}
      width={155}
      height={40}
      priority={priority}
      unoptimized
      className={cn("h-8 w-auto sm:h-10", className)}
    />
  );
}
