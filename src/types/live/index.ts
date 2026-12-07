/**
 * Homepage live-panel shapes from the API, as written in the "Unisonex — API specification for the backend"
 * doc. Money is integer cents, dates are ISO 8601 strings in UTC.
 */

export type ApiLiveEvent = {
  id: string;
  type: "commitment" | "milestone" | "update";
  at: string;
  investorCity?: string;
  amountCents?: number;
  text?: string;
  opportunity: { slug: string; name: string };
};

export type LiveResponse = {
  updatedAt: string;
  committedTodayCents: number;
  investorsToday: number;
  flow: { intervalSeconds: number; pointsCents: number[] };
  nextClosing: { slug: string; name: string; closesAt: string; fundedPercent: number } | null;
  events: ApiLiveEvent[];
};

/* ----------------------------------------------------------------------------
 * The shape the live panel renders
 * ------------------------------------------------------------------------- */

export type LiveEvent = { id: string; text: string; at: number };

export type LiveSnapshot = {
  /** True until the first answer arrives: the UI shows no figures yet. */
  loading?: boolean;
  /** True while the figures are simulated. */
  sample: boolean;
  /** Epoch ms of the last update; null until the first client update. */
  updatedAt: number | null;
  /** Total committed across open rounds today, in the site currency. */
  committedToday: number;
  /** Investors who committed today. */
  investorsToday: number;
  /** Amount committed per interval, oldest first. The last bar is still filling. */
  series: number[];
  /** Newest first. */
  events: LiveEvent[];
  /** The open round closing soonest, from the API. Absent in sample mode, where it is derived from the sample listings. */
  nextClosing?: { slug: string; name: string; closesAt: string; fundedPercent: number } | null;
};
