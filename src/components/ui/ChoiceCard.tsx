import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

/**
 * Pick one of a few options: a coin, a network, an address, a plan. The whole
 * card is the target; a check circle on the right shows the choice. Built on a
 * real radio input (visually hidden), so arrow keys, forms and screen readers
 * work as usual. Every "choose one" in the app uses this, so it is learnt once.
 */
export function ChoiceCard({
  name,
  checked,
  onChange,
  disabled = false,
  title,
  detail,
  aside,
  leading,
  children,
  className,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  title: ReactNode;
  detail?: ReactNode;
  /** Short status on the right, before the check: "Paused". */
  aside?: ReactNode;
  /** An icon or logo before the text. */
  leading?: ReactNode;
  /** Anything under the title and detail. */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "relative flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3 transition-[border-color,background-color] duration-200",
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-green-500 has-[:focus-visible]:ring-offset-2",
        checked ? "border-navy-900 bg-navy-50" : "border-sand-200 bg-white hover:border-navy-300",
        disabled && "cursor-not-allowed opacity-60 hover:border-sand-200",
        className,
      )}
    >
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange} className="sr-only" />
      {leading}
      <span className="min-w-0 flex-1 self-center">
        <span className="block text-[15px] font-semibold text-ink-900">{title}</span>
        {detail && <span className="mt-0.5 block text-xs text-ink-500">{detail}</span>}
        {children}
      </span>
      {aside && <span className="shrink-0 self-center text-xs font-semibold text-ink-500">{aside}</span>}
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center self-center rounded-full border-2 transition-colors",
          checked ? "border-navy-900 bg-navy-900 text-green-400" : "border-sand-300 bg-white",
        )}
      >
        {checked && <Icon name="check" className="size-3.5" strokeWidth={3} />}
      </span>
    </label>
  );
}
