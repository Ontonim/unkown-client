/** Shapes shared across every feature. */

export type ApiError = {
  /** Machine-readable code, e.g. "otp_invalid". */
  code: string;
  /** Plain-English message that can be shown to the user. */
  message: string;
  /** Per-field messages for form inputs, keyed by request field name. */
  fields?: Record<string, string>;
  status?: number;
  retryAfterSeconds?: number;
  attemptsLeft?: number;
  /** On `not_enough_space` (POST /investments): how much room the product has left, in cents. */
  spaceLeftCents?: number;
};

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/** Whether a value typed into a form is still free; `message` says why not. */
export type Availability = { available: boolean; message: string | null };

export type NavItem = { label: string; href: string; description: string };
