"use client";

import { usePasswordForm } from "@/hooks/account/useAccountScreens";
import { errorProps, Field, FormError, Icon, SubmitButton, TextInput } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/** Change password (endpoint 58): the current one, then a new one that meets the three rules. */
export function PasswordForm() {
  const f = usePasswordForm();
  return (
    <form onSubmit={f.submit} noValidate className="space-y-4">
      {f.done && (
        <p role="status" className="rounded-xl bg-success-50 px-4 py-3 text-sm text-success-700">
          Password changed. Use the new one next time you sign in.
        </p>
      )}
      {f.error && <FormError>{f.error}</FormError>}

      <Field id="pw-current" label="Current password" error={f.fields.currentPassword}>
        <TextInput
          id="pw-current"
          type={f.show ? "text" : "password"}
          autoComplete="current-password"
          value={f.current}
          onChange={(e) => f.setCurrent(e.target.value)}
          {...errorProps("pw-current", f.fields.currentPassword)}
        />
      </Field>

      <Field id="pw-new" label="New password" error={f.fields.newPassword}>
        <TextInput
          id="pw-new"
          type={f.show ? "text" : "password"}
          autoComplete="new-password"
          value={f.next}
          onChange={(e) => f.setNext(e.target.value)}
          className="pr-12"
          aria-invalid={f.fields.newPassword ? true : undefined}
          aria-describedby={f.fields.newPassword ? "pw-new-error pw-new-rules" : "pw-new-rules"}
        />
        <button
          type="button"
          onClick={f.toggleShow}
          aria-label={f.show ? "Hide passwords" : "Show passwords"}
          className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-400 hover:text-ink-900"
        >
          <Icon name={f.show ? "eyeOff" : "eye"} className="size-5" />
        </button>
      </Field>

      <ul id="pw-new-rules" className="flex flex-wrap gap-x-5 gap-y-1">
        {f.rules.map((r) => (
          <li key={r.label} className={cn("flex items-center gap-1.5 text-xs", r.ok ? "text-success-700" : "text-ink-500")}>
            <Icon name={r.ok ? "check" : "minus"} className="size-3.5" />
            {r.label}
            <span className="sr-only">{r.ok ? "(done)" : "(not yet)"}</span>
          </li>
        ))}
      </ul>

      <SubmitButton busy={f.pending} busyLabel="Changing…">
        Change password
      </SubmitButton>
    </form>
  );
}
