import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

/**
 * Shared input styling: a border that holds 3:1 against the page at rest, a
 * navy border and soft green halo on focus, and red border and halo when the
 * field is invalid.
 */
export const inputClass =
  "h-12 w-full rounded-xl border border-ink-900/50 bg-surface px-4 text-base text-ink-900 transition-[border-color,box-shadow] duration-200 placeholder:text-ink-400 hover:border-ink-900/70 focus:border-navy-900 focus:shadow-[0_0_0_4px_rgb(16_163_127/0.35)] focus:outline-none aria-invalid:border-danger-700 aria-invalid:hover:border-danger-700 aria-invalid:focus:shadow-[0_0_0_4px_rgb(180_35_24/0.2)]";

export function Field({
  id,
  label,
  hint,
  aside,
  below,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  aside?: ReactNode;
  /** Drawn right under the input, before the hint and error (a strength meter, say). */
  below?: ReactNode;
  /** Shown under the field as `${id}-error`; point the input's aria-describedby at it (see errorProps). */
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-ink-900">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative mt-2">{children}</div>
      {below}
      {hint && <p className="mt-2 text-[13px] text-ink-500">{hint}</p>}
      {error && <FieldError id={id}>{error}</FieldError>}
    </div>
  );
}

function FieldError({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return (
    <p id={`${id}-error`} className={cn("mt-2 flex items-start gap-1.5 text-[13px] font-medium text-danger-700", className)}>
      <Icon name="alert" className="mt-px size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/**
 * A checkbox drawn to match the inputs: a 20px box with the same border, navy
 * when ticked, and a red border and message under it when it has an error.
 */
export function Checkbox({
  id,
  checked,
  onChange,
  error,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
        <span className="relative mt-px flex size-5 shrink-0">
          <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            className="peer size-5 cursor-pointer appearance-none rounded-md border border-ink-900/50 bg-surface transition-colors hover:border-ink-900/70 checked:border-navy-900 checked:bg-navy-900 aria-invalid:border-2 aria-invalid:border-danger-700 aria-invalid:bg-danger-50"
            {...errorProps(id, error)}
          />
          <Icon
            name="check"
            strokeWidth={3}
            className="pointer-events-none absolute inset-0 m-auto size-3.5 text-white opacity-0 peer-checked:opacity-100"
          />
        </span>
        <span>{children}</span>
      </label>
      {error && (
        <FieldError id={id} className="pl-8">
          {error}
        </FieldError>
      )}
    </div>
  );
}

export function TextInput({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function SubmitButton({ busy, busyLabel, children }: { busy: boolean; busyLabel: string; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700 disabled:cursor-wait disabled:opacity-80"
    >
      {busy ? (
        <>
          <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-danger-700/20 bg-danger-50 px-4 py-3 text-sm text-danger-700">
      {children}
    </p>
  );
}

/** Props that tie an input to its Field error, so screen readers read the message with the field. */
export function errorProps(id: string, error: string | undefined) {
  return error ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : {};
}
