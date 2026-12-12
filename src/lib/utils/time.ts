/**
 * Every time the investor sees is in Bangladesh time: UTC+6 all year, with no
 * daylight saving. The API sends UTC; only what is shown changes, so an
 * investor abroad sees the same times as one in Dhaka, and the server and the
 * browser render the same text.
 */
export const APP_TIME_ZONE = "Asia/Dhaka";

const OFFSET_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const shifted = (t: number | Date) => new Date(+t + OFFSET_MS);

/** "2026-12-09": the Bangladesh calendar day a moment falls in. */
export const zoneDayKey = (t: number | Date) => shifted(t).toISOString().slice(0, 10);

/** The year in Bangladesh at that moment. */
export const zoneYear = (t: number | Date) => shifted(t).getUTCFullYear();

/** The hour in Bangladesh, 0 to 23. */
export const zoneHour = (t: number | Date) => shifted(t).getUTCHours();

/** The day of the month in Bangladesh, 1 to 31. */
export const zoneDate = (t: number | Date) => shifted(t).getUTCDate();

/** Midnight in Bangladesh of the day `t` falls in, as epoch ms. */
export const zoneStartOfDay = (t: number) => Math.floor((t + OFFSET_MS) / DAY_MS) * DAY_MS - OFFSET_MS;

/**
 * The chart library draws its time axis in UTC; its timestamps move by this
 * many seconds so the axis reads in Bangladesh time. Undo it when reading a
 * picked candle back.
 */
export const CHART_SHIFT_S = OFFSET_MS / 1000;
