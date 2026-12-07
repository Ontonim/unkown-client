/**
 * Settings for talking to the Unisonex API. The requests themselves go through
 * universalApi in src/actions/universal-api.ts.
 *
 * Set API_BASE_URL (e.g. https://api.unisonex.example/api) and every action
 * talks to the real backend. Leave it unset and the actions answer "This
 * service isn't connected yet"; public pages show the sample content in src/data.
 */

/**
 * The API signs people in with a short-lived access token (sent as
 * `Authorization: Bearer …`) and a one-time refresh token. The website keeps
 * both in HttpOnly cookies on its own domain, so browser scripts never see them.
 */
export const ACCESS_COOKIE = "unisonex_access";
export const REFRESH_COOKIE = "unisonex_refresh";
/** Set when "Keep me signed in" was ticked, so a refreshed session stays persistent. */
export const REMEMBER_COOKIE = "unisonex_remember";

/**
 * The mobile number of a registration waiting for its phone code. The API
 * verifies by mobile, so the verify step needs the full number; it stays in an
 * HttpOnly cookie rather than in the browser's sessionStorage.
 */
export const PENDING_MOBILE_COOKIE = "unisonex_pending_mobile";

/** The API base URL without a trailing slash, or null when no backend is configured. */
export function apiBaseUrl(): string | null {
  const url = process.env.API_BASE_URL?.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

export const isApiConfigured = () => apiBaseUrl() !== null;
