# Server actions → Unisonex API

Every call to the backend goes through a server action in this folder. Set
`API_BASE_URL` in `.env.local` (see `.env.example`) and the whole site uses the
real API; nothing else needs to change. The endpoint numbers match the
"Unisonex — API specification for the backend" doc.

| File | Action | Endpoint | Used by |
| --- | --- | --- | --- |
| `auth/register.ts` | `registerInvestor` | 1. `POST /auth/register` | `/register` form |
| `auth/register.ts` | `verifyRegistrationCode` | 2. `POST /auth/register/{id}/otp/verify` | `/register/verify` |
| `auth/register.ts` | `resendRegistrationCode` | 3. `POST /auth/register/{id}/otp/resend` | `/register/verify` |
| `auth/login.ts` | `signIn` | 4. `POST /auth/login` | `/login` |
| `auth/login.ts` | `signOut` | 5. `POST /auth/logout` | Account tab, Sign out |
| `auth/session.ts` | `getCurrentUser` | 6. `GET /me` | not wired yet (no account menu) |
| `auth/password.ts` | `requestPasswordReset`, `resetPassword` | 7–8. `/auth/password/*` | pages not built yet |
| `public/opportunities.ts` | `getOpportunities` | 9. `GET /opportunities` | home, `/opportunities`, deal pages, sitemap |
| `public/opportunities.ts` | `getOpportunity` | 10. `GET /opportunities/{slug}` | `/opportunities/{slug}` |
| `public/opportunities.ts` | `getDocumentLink` | 11. `GET …/documents/{id}` | not wired yet (data room is locked) |
| `public/live.ts` | `getLiveSnapshot` | 12. `GET /live` | homepage live panel (polls every 10 s) |
| `public/stats.ts` | `getStats` | 13. `GET /stats` | home, `/due-diligence`, `/companies` |
| `public/stats.ts` | `getPlatform` | 14. `GET /platform` | not wired yet (fee and legal names are still in `data/site.ts`) |
| `public/companies.ts` | `submitCompanyApplication` | 15. `POST /companies/applications` | `/companies/apply` |
| `lib/api/investor-data.ts` | `getViewer` | 6. `GET /me` (checked) | every `/app` screen |
| `lib/api/investor-data.ts` | `getWalletSummary` | 16. `GET /wallet/summary` | balance chip, Home, Wallet |
| `lib/api/investor-data.ts` | `getUnreadCount` | 17. `GET /notifications/unread-count` | bell in the app top bar |

Endpoints 16 and up are in `docs/backend-docs/` (one file per feature, start with its README). Signed-in reads
live in `src/lib/api/investor-data.ts` (server components call them directly)
and every response there is checked against its decoder in
`src/lib/api/schemas` before use.

## How it works

- `src/actions/universal-api.ts`: `universalApi({ endpoint, method, data })` is
  the one place that calls `fetch`: base URL, JSON, session cookie, client IP,
  10 s timeout, and the spec's error shape mapped to `{ code, message, fields }`.
  Pass `saveSession: true` on sign-in calls. Settings (`API_BASE_URL`, cookie name)
  are in `src/lib/api/config.ts`.
  The site's own errors (not configured, network, validation) are in
  `src/lib/api/errors.ts`.
- `src/lib/api/cookies.ts`: the API's `unisonex_session` cookie is copied onto
  this site's domain after sign-in (HttpOnly, Secure in production) and sent
  back to the API on requests that need a session. The browser never sees the
  API directly, so the API needs no CORS setup. `src/lib/api/client-ip.ts`
  forwards the visitor's IP so rate limits apply per person.
- `src/lib/api/public-data.ts`: cached reads for public pages (`'use cache'`):
  listings for minutes, stats for hours, the live panel for seconds, settings
  for a day. A failed read throws, so a broken API shows an error page rather
  than sample numbers dressed as real ones.
- `src/lib/api/mappers.ts`: turns API responses (cents, ISO dates, codes) into
  the shapes the components already use (`Deal`, `LiveSnapshot`). Request and
  response types live in `src/types/<feature>`.
- Every action returns `{ ok: true, data }` or `{ ok: false, error }` and
  re-checks its input on the server.

## Without a backend

With `API_BASE_URL` empty, public pages show the sample content from
`src/data` and the live panel runs its simulation labelled "Sample data".
The forms have no mocks: every action answers "This service isn't connected
yet" until the API is set.
