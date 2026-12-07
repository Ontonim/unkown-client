import { apiBaseUrl } from "@/lib/api/config";
import { readSession } from "@/lib/api/cookies";

/**
 * Live streams (Server-Sent Events) from the API, passed through this server
 * so the access token stays in its HttpOnly cookie: the browser opens
 * /api/live/<path>, this route opens <API>/stream/<path> with the token and
 * pipes the events back unchanged.
 *
 * Only the streams below are passed through. Until the API serves them, the
 * route answers 404 and the app keeps polling (src/hooks/shared/useLive.ts).
 */
const ALLOWED = [
  /^me\/events$/, // the investor's own events: deposits, payouts, notifications, balance
  /^live$/, // platform activity (Home's "Today on Unisonex")
  /^products\/[a-z0-9][a-z0-9-]{0,119}\/unit-value$/, // new and updated candles
  /^products\/[a-z0-9][a-z0-9-]{0,119}\/funding$/, // pool, investors and space left
];

// No `dynamic` config: with Cache Components, a handler that reads params, cookies and headers already runs on every request.
export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  if (!ALLOWED.some((re) => re.test(path))) return new Response(null, { status: 404 });

  const base = apiBaseUrl();
  if (!base) return new Response(null, { status: 503 });
  const token = await readSession();
  if (!token && path !== "live") return new Response(null, { status: 401 });

  const search = new URL(request.url).search;
  // On a reconnect the browser says which event it saw last, so the API can send what was missed.
  const lastEventId = request.headers.get("last-event-id");
  const upstream = await fetch(`${base}/stream/${path}${search}`, {
    headers: {
      Accept: "text/event-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(lastEventId ? { "Last-Event-ID": lastEventId.slice(0, 128) } : {}),
    },
    signal: request.signal,
    cache: "no-store",
  }).catch(() => null);

  if (!upstream?.ok || !upstream.body || !upstream.headers.get("content-type")?.includes("text/event-stream")) {
    return new Response(null, { status: upstream?.status === 401 ? 401 : 404 });
  }
  return new Response(upstream.body, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" },
  });
}
