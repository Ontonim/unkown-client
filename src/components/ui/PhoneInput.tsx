"use client";

import type { ComponentProps } from "react";
import { useCountryPicker } from "@/hooks/ui/usePicker";
import { findCountry } from "@/lib/utils/countries";
import { dialCode, searchDialCodes } from "@/lib/utils/phone";
import { cn } from "@/lib/utils/cn";
import { CountryFlag } from "./CountryFlag";
import { CountryPanel } from "./CountryPicker";
import { inputClass } from "./FormFields";
import { Icon } from "./Icon";

/**
 * A phone number with its country: a button with the flag and calling code
 * ("+880") that opens the same searchable country list as CountryPicker
 * (searchable by name or by code), and the number beside it. The number
 * input carries `id`, so the field's <label> and error belong to it.
 */
export function PhoneInput({
  id,
  country,
  onCountryChange,
  className,
  ...input
}: {
  id: string;
  /** ISO 3166-1 alpha-2, e.g. "BD". */
  country: string;
  onCountryChange: (code: string) => void;
} & Omit<ComponentProps<"input">, "id" | "type">) {
  const { open, root, button, openList, close, ...panel } = useCountryPicker(country, onCountryChange, searchDialCodes);
  const selected = findCountry(country);
  const code = dialCode(country);

  return (
    <div ref={root} className="relative flex gap-2">
      <button
        ref={button}
        type="button"
        id={`${id}-country`}
        onClick={open ? () => close() : openList}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={selected ? `Country code: ${selected.name} ${code}. Change` : "Choose a country code"}
        className={cn(
          // The input styling without its full width: the code takes only the room it needs.
          inputClass.replace("w-full", "w-auto"),
          "flex shrink-0 items-center gap-2 px-3 tabular",
          open && "border-navy-900 shadow-[0_0_0_4px_rgb(16_163_127/0.35)]",
        )}
      >
        <CountryFlag code={country} />
        <span className="text-ink-900">{code}</span>
        <Icon name="chevronDown" className={cn("size-4 text-ink-500 transition-transform duration-200", open && "rotate-180")} />
      </button>

      <input id={id} type="tel" inputMode="tel" className={cn(inputClass, "min-w-0 flex-1 tabular", className)} {...input} />

      {open && (
        <CountryPanel
          {...panel}
          close={close}
          value={country}
          title="Country code"
          searchPlaceholder="Search country or code"
          searchLabel="Search for a country or calling code"
          trailing={(c) => <span className="shrink-0 text-sm text-ink-500 tabular">{dialCode(c)}</span>}
        />
      )}
    </div>
  );
}
