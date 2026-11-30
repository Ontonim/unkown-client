# Invest: estimate, start, cancel, auto-renew

| | |
| --- | --- |
| Status | Later · frontend Step 5, not started |
| Screens | Invest sheet on the product page, success screen |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

The `Investment` object is in [01-shared-objects.md](01-shared-objects.md).

### 28. `GET /products/{slug}/estimate?plan=&lockDays=&amountCents=`

The invest sheet's three cases, updated as the investor types the amount.

```json
{
  "currency": "USD",
  "amountCents": 100000,
  "returnsAt": "2026-12-14T15:17:00Z",
  "goodCents": 103100,
  "expectedCents": 102200,
  "poorCents": 100000,
  "basis": "history_90d"
}
```

| Field | Notes |
| --- | --- |
| `goodCents`, `expectedCents`, `poorCents` | What comes back, **after fees**. Good is the best quarter of past results, poor the worst quarter |
| `poorCents` | For Low risk, never below `amountCents` (the money in is protected) |
| `returnsAt` | When the money would come back if invested now |
| `basis` | `"history_90d"` or `"company_forecast"` when there are fewer than 30 days of data |

| # | Endpoint | Purpose |
| --- | --- | --- |
| 44 | `POST /investments` | Start an investment |
| 45 | `POST /investments/{id}/cancel` | Within 15 minutes |
| 46 | `PATCH /investments/{id}` | `{ autoRenew }` |

`POST /investments` (with `Idempotency-Key`):

```json
{
  "productSlug": "dhaka-tea-co-premium-blend",
  "plan": "low_risk",
  "lockDays": 15,
  "amountCents": 100000,
  "autoRenew": false,
  "acceptedRisk": true
}
```

Answers `201` with an `Investment`. Errors the app handles by `code`:

| `code` | When | The app shows |
| --- | --- | --- |
| `kyc_required` | KYC not approved | Opens the identity check |
| `insufficient_funds` | Not enough available | "Deposit $X to invest" |
| `below_minimum` · `above_maximum` | Outside limits | The limit under the amount |
| `not_enough_space` | Pool almost full; include `spaceLeftCents` in the error | "Only $120 of space is left" |
| `campaign_closed` | Window ended | "This product just closed" |
| `cancel_window_passed` | Cancel after 15 minutes | "Can no longer be cancelled" |
