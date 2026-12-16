import type { ComponentProps } from "react";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import type { ApiError } from "@/types/shared";
import { ButtonLink, FormError } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const variants = {
  primary: "bg-navy-900 text-white hover:bg-navy-700",
  secondary: "border border-ink-900/20 text-ink-900 hover:border-ink-900",
  danger: "bg-danger-700 text-white",
};

/** The Team screens' button: pill shaped, 44 px tall. */
export function TeamButton({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: keyof typeof variants }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-11 shrink-0 items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-70",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

/** A refusal in plain words; "verify your identity" comes with the way there. */
export function TeamError({ error }: { error: ApiError | null }) {
  if (!error) return null;
  if (error.code === "kyc_required") return <VerifyFirst />;
  return <FormError>{error.message}</FormError>;
}

export function VerifyFirst() {
  return (
    <div className="rounded-2xl border border-sand-200 bg-sand-50 p-5">
      <p className="text-[15px] font-semibold text-ink-900">Verify your identity first</p>
      <p className="mt-1 text-sm text-ink-500">Teams are for verified investors. The check takes about ten minutes.</p>
      <ButtonLink href={IDENTITY_PATH} className="mt-4">
        Start the identity check
      </ButtonLink>
    </div>
  );
}
