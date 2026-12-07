import {
  AE, AU, BD, BH, CA, CN, DE, EG, ES, ET, FR, GB, GH, HK, ID, IE, IN, IT, JP, KE, KR, KW, LK, MA, MV, MY, NG, NL, NP, NZ, OM, PH, PK, QA, RW,
  SA, SE, SG, TH, TR, TZ, UG, US, VN, ZA,
} from "country-flag-icons/react/3x2";
import { cn } from "@/lib/utils/cn";

/**
 * Flags as drawings, not emoji: Windows shows a flag emoji as two letters.
 * Only the offered countries (src/lib/utils/countries.ts) are imported, so
 * the rest stay out of the bundle. Add a flag here when adding a country.
 */
const flags = {
  AE, AU, BD, BH, CA, CN, DE, EG, ES, ET, FR, GB, GH, HK, ID, IE, IN, IT, JP, KE, KR, KW, LK, MA, MV, MY, NG, NL, NP, NZ, OM, PH, PK, QA, RW,
  SA, SE, SG, TH, TR, TZ, UG, US, VN, ZA,
} as const;

export const hasFlag = (code: string): code is keyof typeof flags => code in flags;

/** A country's flag, 3:2, with a hairline so white flags show on white. Decorative: the name is always next to it. */
export function CountryFlag({ code, className }: { code: string; className?: string }) {
  const Flag = hasFlag(code) ? flags[code] : null;
  return (
    <span aria-hidden="true" className={cn("inline-flex aspect-[3/2] w-6 shrink-0 overflow-hidden rounded-[3px] bg-sand-200 ring-1 ring-ink-900/10", className)}>
      {Flag && <Flag className="size-full" />}
    </span>
  );
}
