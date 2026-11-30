import type { ComponentProps } from "react";
import { countries } from "@/lib/utils/countries";
import { Icon, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/** A country picker sending ISO 3166-1 alpha-2 codes, as the API expects. */
export function CountrySelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <>
      <select className={cn(inputClass, "appearance-none pr-10", className)} {...props}>
        <option value="">Choose a country</option>
        {countries.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink-500" />
    </>
  );
}
