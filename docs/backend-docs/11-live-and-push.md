# Live updates, portfolio history, push notifications and data fixes

| | |
| --- | --- |
| Status | **Needed next** · frontend built and waiting (it polls until the streams exist) |
| Screens | Every signed-in screen: the balance chip, Home (panel, Returning soon, Today on Unisonex), Portfolio (rows, payout calendar), the investment page, Wallet (deposits and withdrawals in progress), the bell. Product pages (funding bar, unit value chart) |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |
| Replaces | "Still to agree" item 1 in [09-speed-accessibility.md](09-speed-accessibility.md#still-to-agree) and item 1 in [08-notifications-account.md](08-notifications-account.md#still-to-agree): both are decided here |

| # | Endpoint | Body | Answers |
| --- | --- | --- | --- |
| 60 | `GET /stream/me/events` | | `text/event-stream`: the investor's own events ([section 2](#2-60-get-streammeevents)) |
| 60a | `GET /stream/live` | | `text/event-stream`: the same body as 12 |
| 60b | `GET /stream/products/{slug}/funding` | | `text/event-stream`: the same body as 25, funding part |
| 60c | `GET /stream/products/{slug}/unit-value?range=` | | `text/event-stream`: the same body as 26 |
| 61 | `GET /portfolio/history?range=7D\|1M\|3M\|1Y\|ALL` | | `PortfolioHistory` |
| 62 | `GET /push/vapid-public-key` | | `{ publicKey }` |
| 63 | `POST /me/push-subscriptions` | JSON `PushSubscription` | `{ id }`, `201` |
| 64 | `DELETE /me/push-subscriptions/{id}` | | `204` |
| 53 | `GET /me/notification-settings` and `PUT` | | **Changed**: a new `push` group beside `email` ([section 4](#4-push-notifications-62-to-64-and-53)) |

Work in this order. Each step is useful on its own:

1. **Endpoint 60** (`/stream/me/events`). This is what makes the app feel
   live: payouts, deposits and the balance update the moment they happen.
2. **Endpoints 60a to 60c**, the three public-data streams.
3. **Endpoint 61** ([section 5](#5-61-get-portfoliohistoryrange7d1m3m1yall)), for the chart on Portfolio.
4. **Endpoints 62 to 64** and the `push` settings, for notifications when
   the app is closed.
5. **The data fixes** in [section 6](#6-data-fixes-in-existing-endpoints).
   They need no new endpoints.

## Before you start

- **Streams are Server-Sent Events** (`text/event-stream`), not WebSockets.
  The browser reconnects by itself, and SSE passes through ordinary HTTP
  proxies.
- **The browser never talks to the API directly.** It opens
  `/api/live/<path>` on the website. The website opens `<API>/stream/<path>`
  with `Authorization: Bearer <access token>` and pipes the bytes back
  unchanged (`src/app/api/live/[...path]/route.ts`). It also forwards the
  `Last-Event-ID` header when the browser reconnects.
- **Until a stream exists, the app polls.** When `/stream/...` answers `404`,
  or anything that isn't `text/event-stream`, the app quietly polls the
  matching GET. So you can ship one stream at a time. The website switches to
  streams with `NEXT_PUBLIC_LIVE_STREAM=1` once endpoint 60 is live.
- **Every event carries the full current state of what changed**, never a
  difference. If an event is lost, the next one still puts the screen right.
- **Money, dates and IDs follow [00-rules.md](00-rules.md)** exactly as in
  the GET endpoints. The app checks stream events against the same decoders
  (`src/lib/api/schemas`); an event that doesn't match is dropped and logged
  as `[api contract]`, and the screen waits for the next one.

## 1. How every stream behaves

| | |
| --- | --- |
| Response headers | `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `X-Accel-Buffering: no` (stops nginx from buffering) |
| Compression | **Off** for `/stream/*`. gzip holds events back until a buffer fills |
| Auth | 60 needs the Bearer token. **60a to 60c need none**. A missing or expired token answers `401` before the stream starts (rule 10). The website then refreshes the session and reconnects |
| Token expiry during a stream | Access tokens last 15 minutes. When the token used to open the stream expires, **end the stream** (close the connection). The browser reconnects through the website, which sends a fresh token |
| Keep-alive | Send a comment line `: ping` every **20 seconds**, so proxies and load balancers don't close a quiet connection |
| Event format | Unnamed events (no `event:` line), so the browser's `onmessage` gets them. One `data:` line of JSON per event |
| Event IDs | Give every event on endpoint 60 an `id:` that increases (a sequence number or a ULID). 60a to 60c need no IDs |
| Reconnect hint | Send `retry: 3000` once at the start (the browser waits 3 s before reconnecting) |
| First event | **Send the current state as soon as the stream opens.** For 60a to 60c that is the full GET body. For 60, a `hello` event ([below](#hello)) |
| Limits | At most **3 open streams per investor** for 60 (several tabs). Close the oldest when a 4th opens |
| Time out | Close any stream after **60 minutes** at most. The browser reconnects at once, and stale connections never pile up |

Example of the raw bytes on the wire:

```
retry: 3000

id: 1042
data: {"type":"hello","serverTime":"2026-12-02T15:17:00Z"}

: ping

id: 1043
data: {"type":"balance.changed","wallet":{...}}

```

Each event ends with one blank line.

## 2. 60. `GET /stream/me/events`

Everything that changes for the signed-in investor. Every event's `data` is
an object with a `type` and the full current object it is about.

| `type` | Send when | Other fields | The app then |
| --- | --- | --- | --- |
| `hello` | The stream opens | `serverTime` (date-time) | Knows the stream works; stops polling |
| `balance.changed` | Any part of the balance changes: a deposit is credited, an investment starts, a payout lands, a withdrawal is requested or rejected, a cancel | `wallet`: the same body as endpoint 16 | Glides the balance chip and the Home and Wallet figures to the new amounts |
| `investment.updated` | An investment's `currentValueCents` or `status` changes, or auto-renew is switched (on another device too) | `investment`: the same `Investment` as endpoint 49 | Updates that row in Portfolio and Home, and the investment page |
| `investment.completed` | An investment becomes `"paid_out"` | `investment`: the same `Investment` as endpoint 49, with `result` set | Turns the countdown into the result ("+$8.20 profit") and shows a short message |
| `portfolio.changed` | Any of the three portfolio figures changes | `summary`: the same body as endpoint 47 | Updates the Portfolio card and Home's "profit on what's running now" |
| `transaction.updated` | A deposit or withdrawal is created, or its `status`, `crypto.confirmations` or `crypto.txHash` changes | `transaction`: the same `Transaction` as endpoint 35 | Shows "12 of 20 confirmations" counting up, then "Received", without a refresh |
| `notification.created` | A notification is created (anything that appears in endpoint 51) | `notification`: the same `Notification` as in endpoint 51; `unreadCount`: integer, as endpoint 17 | Bumps the bell's count and shows the title as a short message on screen |

<a id="hello"></a>Examples:

```json
{ "type": "hello", "serverTime": "2026-12-02T15:17:00Z" }
```

```json
{
  "type": "investment.completed",
  "investment": { "id": "inv_8f2c", "status": "paid_out", "result": { "payoutCents": 30585, "profitCents": 585, "transactionFeeCents": 15, "endUnitValue": 102.0, "paidOutAt": "2026-12-03T01:15:04Z" }, "...": "every other Investment field" }
}
```

```json
{
  "type": "transaction.updated",
  "transaction": { "id": "txn_1", "type": "deposit", "status": "pending", "crypto": { "confirmations": 13, "confirmationsRequired": 20, "...": "..." }, "...": "every other Transaction field" }
}
```

**Rules for this stream**

1. **One change can make several events.** A payout sends
   `investment.completed`, `balance.changed`, `portfolio.changed` and
   `notification.created`, in that order, together.
2. **Send `investment.updated` for value changes at most once every 5
   seconds per investment.** The rows don't need every tick.
3. **`transaction.updated` for each new confirmation**, up to
   `confirmationsRequired`. Then one more when `status` becomes
   `"completed"` or `"failed"`.
4. **Resume after a drop.** When the request has a `Last-Event-ID` header,
   send every event after that ID that the investor missed, if you still have
   it (keep at least the last **10 minutes**). If it is older, send a
   `hello` with `"resync": true` instead. The app then re-reads every screen
   once.
5. **An unknown `type`** is ignored by the app. To add a type, add it here
   first (rule 5).
6. **An admin acting as the investor** ("act as", see
   [02-app-shell.md](02-app-shell.md)) gets the same stream as the investor.

## 3. The public-data streams: 60a, 60b, 60c

These are what [09-speed-accessibility.md](09-speed-accessibility.md#still-to-agree)
proposed. They are now decided as below. Each event's `data` is **exactly the
JSON the matching GET returns**, with no `type` wrapper.

| # | Stream | `data` is the same body as | Send when | Today the app polls |
| --- | --- | --- | --- | --- |
| 60a | `GET /stream/live` | 12 `GET /live` | The live snapshot changes (a commitment, a round closing) | every 10 s |
| 60b | `GET /stream/products/{slug}/funding` | 25 `GET /products/{slug}`, the `campaign` and `limits` parts as one object `{ campaign, limits }` | Raised, investors or space left change | every 15 s |
| 60c | `GET /stream/products/{slug}/unit-value?range=1D\|7D\|1M\|6M\|ALL` | 26 `GET /products/{slug}/unit-value` | A candle is added, or the open candle changes | every 60 s |

60a needs no sign-in, so it must be safe to send to anyone: no investor names,
only what endpoint 12 already shows. Send 60b and 60c at most once a second
per product, even when many investments arrive together.

## 4. Push notifications: 62 to 64 and 53

The website becomes installable (a PWA) and asks the investor, after their
first investment, whether to turn on notifications. Push uses the standard
**Web Push protocol with VAPID keys** (RFC 8030 and 8292). Libraries:
`web-push` for Node, `pywebpush` for Python, `webpush-go` for Go.

### 62. `GET /push/vapid-public-key`

No sign-in. The public half of your VAPID key pair, base64url.

```json
{ "publicKey": "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U" }
```

Make one key pair for production and keep it. Changing it ends every
subscription.

### 63. `POST /me/push-subscriptions`

What the browser's `pushManager.subscribe()` returned, saved for this investor.

```json
{
  "endpoint": "https://fcm.googleapis.com/fcm/send/dAbC…",
  "keys": { "p256dh": "BNc…", "auth": "tBH…" },
  "userAgent": "Chrome 131 on Android"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `endpoint` | `https://` URL | Unique per browser. **The same `endpoint` twice updates the first one** and answers its `id`, not an error |
| `keys.p256dh`, `keys.auth` | string | base64url, as the browser gives them |
| `userAgent` | string | For the investor's own list of devices later. Up to 200 characters |

Answers `{ "id": "psub_1" }` with `201`, or `200` when it updated an existing one.

### 64. `DELETE /me/push-subscriptions/{id}`

`204`. Sent when the investor turns notifications off on this device, and on
sign-out. A subscription that doesn't exist also answers `204`.

### What to send and when

Send a push for every notification you create for endpoint 51, when the
investor's `push` setting for its group is on:

| Notification `type` (endpoint 51) | Settings group |
| --- | --- |
| `payout`, `unlocked`, `renewed`, `renew_skipped` | `investments` |
| `deposit_received`, `withdrawal_sent`, `withdrawal_rejected` | `wallet` |
| `closing_soon`, `campaign_resumed` | `watchlist` |
| `company_update` | `companyUpdates` |
| `kyc_approved`, `kyc_rejected`, `new_device`, `platform_message` | Always sent |

The push's title and body are the notification's own `title` and `body`.
Nothing is pushed for an admin's actions in an act-as session, as with
notifications.

The push payload (encrypted by the library) is one JSON object:

```json
{
  "title": "Premium tea blend paid out $305.85",
  "body": "Profit $5.85, fee $0.15.",
  "url": "/app/portfolio/inv_8f2c",
  "tag": "inv_8f2c",
  "notificationId": "ntf_1"
}
```

| Field | Notes |
| --- | --- |
| `url` | **A path on the website**, built from the notification's `link`: `investment` → `/app/portfolio/{id}`, `transaction` → `/app/wallet/history/{id}`, `product` → `/app/products/{id}`, `kyc` → `/app/account/identity`, `security` → `/app/account/security`, `none` → `/app/notifications`. Opened when the notification is tapped |
| `tag` | A later push with the same tag replaces the earlier one on the phone (e.g. a deposit's confirmations) |

Send with `TTL: 86400` (a day) and `Urgency: high` for `payout`, `new_device`
and `withdrawal_rejected`, `normal` for the rest. **When the push service
answers `404` or `410`, delete that subscription**: the browser has dropped it.

### 53. Notification settings: the new `push` group

`GET` and `PUT` gain a `push` object with the same four groups as `email`.
Adding it is safe (rule 8). Start every investor with all four `push` groups on.

```json
{
  "email": { "investments": true, "wallet": true, "watchlist": false, "companyUpdates": true },
  "push": { "investments": true, "wallet": true, "watchlist": true, "companyUpdates": false }
}
```

`PUT` may send only `email`, only `push`, or both. Keep the part not sent as
it was.

## 5. 61. `GET /portfolio/history?range=7D|1M|3M|1Y|ALL`

The line on the Portfolio card: what the investor's money was worth over time.

```json
{
  "currency": "USD",
  "range": "1M",
  "points": [
    { "at": "2026-11-03T00:00:00Z", "investedCents": 150000, "valueCents": 150000, "profitToDateCents": 0 },
    { "at": "2026-11-04T00:00:00Z", "investedCents": 200000, "valueCents": 201240, "profitToDateCents": 1240 }
  ]
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `range` | enum | The one asked for. Unknown → `1M` |
| `points` | list, oldest first | **7D: one point per hour** (168). **1M and 3M: one per day.** **1Y and ALL: one per week**. At most 400 points. `[]` for an investor with no history |
| `points[].at` | date-time | The start of the hour, day or week, UTC |
| `points[].investedCents` | integer | Same meaning as `investedNowCents` (47) at that moment |
| `points[].valueCents` | integer | Same meaning as `currentValueCents` (47) at that moment |
| `points[].profitToDateCents` | integer | Same meaning as `allTimeProfitCents` (47) **plus** the running profit (`valueCents − investedCents`) at that moment. Negative for a loss |

The last point must match endpoint 47 right now. Cache it for at most 5
minutes per investor.

## 6. Data fixes in existing endpoints

No new endpoints. These make the screens look alive and honest.

| Endpoint | Fix | Why |
| --- | --- | --- |
| 12 `GET /live` | **Don't send `events` older than 24 hours.** With nothing newer, send `[]` | The panel showed "1249 min ago" as the latest activity. With an empty list the app hides that part instead |
| 12 `GET /live` | `committedTodayCents` and `investorsToday` reset at **00:00 in the platform's time zone**. Tell the frontend which zone | "Today" must mean the same day everywhere |
| 13 `GET /stats` | Every figure from real data. **`companiesFunded` must agree with `raisedTotalCents`** (the site showed 0 companies next to $6.1M raised). **`diligence.funnel` counts must be the real number reaching each stage**: the site shows the last stage ÷ the first as the pass rate, so five equal counts read as "100% of applicants pass" | The public page quotes these. A contradiction reads as made up |
| 25 `GET /products/{slug}` | Fill `metrics.unitsSold30d`, `revenue30dCents`, `stockInMarket` and `marginPercent` from the company's sales data (endpoint 27 already has it). `null` only when the company truly doesn't report it | Every metric currently shows "Not reported", which makes product pages look empty |
| 33 `GET /home` | `returningSoon`: the investor's `"active"` and `"calculating"` investments, **soonest `maturesAt` first**, at most 5 | Home's "Returning soon" and the panel's "next payout" line take the first one |
| 48 `GET /investments?status=active` | Ordered by `maturesAt`, soonest first | The payout calendar groups rows by day |

## Checking your work with the app

1. **Stream 60 by hand**: `curl -N -H "Authorization: Bearer <token>" <API>/stream/me/events`.
   You should see `retry`, the `hello` event, then a `: ping` every 20 s.
   Make a deposit or let a 24-hour investment end, and the events appear.
2. **Through the website**: set `NEXT_PUBLIC_LIVE_STREAM=1` in the website's
   `.env.local`, sign in, and open the browser's Network tab. `/api/live/me/events`
   stays open, with type `eventsource`, and the balance chip changes by itself
   when money moves.
3. **Contract errors** show in the website server log as
   `[api contract] stream me/events $.investment.currentValueCents: expected integer, got string`.
4. **Push**: [web-push-codelab.glitch.me](https://web-push-codelab.glitch.me/)
   can send a test push to a subscription you saved with endpoint 63.

## Still to agree

1. **The time zone** that "today" uses in endpoint 12.
2. **How long event history is kept** for resuming (rule 4 in section 2):
   10 minutes is the minimum the app needs. Longer is fine.
3. **Hosting for long-lived connections.** Streams hold a connection open per
   tab. Check that your host and any proxy in front allow connections of 60
   minutes, and say how many open streams one server can hold.
