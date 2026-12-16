import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * The two sign-up steps, numbered as the forms count them ("Step 1 of 2"),
 * and the identity check that follows once the account exists. Shared by
 * /register and /register/verify so both pages tell the same story.
 */
const steps = [
  { title: "Your details", body: "Username, mobile number and password. About two minutes, and no fees to open or hold an account." },
  { title: "Confirm your phone", body: "A short code by text message, so only you can use this account." },
] as const;

export function RegisterSteps({ current }: { current: 0 | 1 }) {
  return (
    <ol className="border-t border-white/10">
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "current" : "next";
        return (
          <li
            key={s.title}
            aria-current={state === "current" ? "step" : undefined}
            className="grid grid-cols-[2.5rem_1fr] border-b border-white/10 py-5"
          >
            <span
              className={cn(
                "mt-0.5 flex size-6 items-center justify-center rounded-full text-[11px] tabular",
                state === "done" && "bg-green-400 text-navy-950",
                state === "current" && "border border-green-400 text-green-400",
                state === "next" && "border border-white/25 text-navy-200",
              )}
            >
              {state === "done" ? <Icon name="check" className="size-3.5" strokeWidth={3} /> : i + 1}
              {state === "done" && <span className="sr-only">Done:</span>}
            </span>
            <span>
              <span className={cn("block font-medium", state === "next" ? "text-navy-200" : "text-white")}>{s.title}</span>
              <span className="mt-1 block text-sm text-navy-200">{s.body}</span>
            </span>
          </li>
        );
      })}
      <li className="grid grid-cols-[2.5rem_1fr] border-b border-white/10 py-5">
        <span className="mt-0.5 flex size-6 items-center justify-center rounded-full border border-dashed border-white/25 text-navy-200">
          <Icon name="shield" className="size-3.5" />
        </span>
        <span>
          <span className="block font-medium text-navy-200">Then: identity check</span>
          <span className="mt-1 block text-sm text-navy-200">
            After you sign in. A bank-grade ID check, usually done in about ten minutes.
          </span>
        </span>
      </li>
    </ol>
  );
}
