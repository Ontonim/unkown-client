# Shared objects

| | |
| --- | --- |
| Status | Needed now (used by Browse and Home) |
| Screens | Product cards, Home, Portfolio |
| Checked by | `src/lib/api/schemas/browse.ts and src/lib/api/schemas/investment.ts` |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

These objects appear in several feature files. The fields are the same everywhere.

### Money and plan enums

| Name | Values |
| --- | --- |
| `plan` | `"high_risk"` · `"low_risk"` |
| `lockDays` | `1` for High risk (24 hours) · `7` or `15` for Low risk |
| Investment `status` | `"active"` · `"calculating"` · `"paid_out"` · `"cancelled"` |
| Campaign `status` | `"scheduled"` · `"live"` · `"paused"` · `"fully_funded"` · `"closed"` · `"completed"`. **`"paused"`** is new: no new investments while a company or admin has paused it; running investments carry on. Until the app is updated it shows `"paused"` as closed |
| Estimate `basis` | `"history_90d"` · `"company_forecast"` |
| Transaction `type` | `"deposit"` · `"withdrawal"` · `"invest"` · `"invest_cancel"` · `"payout"` · `"transaction_fee"` · `"withdrawal_fee"` · `"network_fee"` · **`"adjustment"`** (an admin changed the balance) · **`"payout_adjustment"`** (a payout corrected later) |
| Transaction `status` | `"pending"` · `"completed"` · `"failed"` · `"reversed"` |

### ProductSummary (cards on Home, Explore, Watchlist)

```json
{
  "slug": "dhaka-tea-co-premium-blend",
  "name": "Premium tea blend",
  "imageUrl": "https://cdn.example/p/123.jpg",
  "category": "food_and_drink",
  "company": { "slug": "dhaka-tea-co", "name": "Dhaka Tea Co", "logoUrl": null, "countries": ["BD", "GB"] },
  "plans": ["high_risk", "low_risk"],
  "estimate": { "minPercent": 4.2, "maxPercent": 7.5, "basis": "history_90d" },
  "unitsSold30d": 8420,
  "campaign": {
    "status": "live",
    "currency": "USD",
    "targetCapCents": 5000000,
    "poolCents": 3200000,
    "investorCount": 214,
    "startsAt": "2026-11-20T09:00:00Z",
    "endsAt": "2026-12-05T13:00:00Z"
  },
  "watched": false
}
```

| Field | Notes |
| --- | --- |
| `estimate` | The range on the card: what $1,000 would return, in percent, **after fees**, for the product's shortest plan (High risk when offered, otherwise Low risk 7 days). `minPercent` is the poor case and `maxPercent` the good case of endpoint 28 for that plan. `basis` as in endpoint 28. `null` when there is neither history nor a forecast |
| `unitsSold30d` | Units sold in the last 30 days, from sales data |
| `campaign.poolCents` | Money invested and not yet paid out or cancelled. The product page's `limits.spaceLeftCents` is `targetCapCents − poolCents` |
| `watched` | Whether this investor saved it. `false` when signed out |
| `funding` | `null` for a classic product. For a **funding round**, see below |

`funding` for a funding round (a project that raises money in a fixed window,
with one plan):

```json
{
  "model": "round",
  "plan": "low_risk",
  "ownContributionCents": 2000000,
  "fixedReturnPercent": 6.5,
  "slotHours": [],
  "workEndsAt": "2026-12-30T00:00:00Z",
  "payoutAt": "2026-12-31T00:00:00Z",
  "releasedAt": null
}
```

| Field | Notes |
| --- | --- |
| `plan` | The round's one plan |
| `ownContributionCents` | The company's own money in the project; `null` when not given. The app shows own + `targetCapCents` = project total |
| `fixedReturnPercent` | Low risk only: the fixed return paid on `payoutAt`. `null` for High risk |
| `slotHours` | High risk only: the slots to choose from, in hours (4, 8, 12, 16, 24). Each slot's result is set by the company and **never sent** before it ends |
| `workEndsAt`, `payoutAt` | Low risk only |
| `releasedAt` | When the money was sent to the company; `null` before |

A round has `estimate: null`.

### Investment (Portfolio, investment page, invest success)

```json
{
  "id": "inv_8f2c",
  "product": { "slug": "dhaka-tea-co-premium-blend", "name": "Premium tea blend", "imageUrl": null, "companyName": "Dhaka Tea Co" },
  "plan": "high_risk",
  "lockDays": 1,
  "currency": "USD",
  "amountCents": 100000,
  "status": "active",
  "autoRenew": true,
  "createdAt": "2026-11-29T15:17:00Z",
  "maturesAt": "2026-11-30T15:17:00Z",
  "cancellableUntil": "2026-11-29T15:32:00Z",
  "startUnitValue": 120.0,
  "currentUnitValue": 121.38,
  "currentValueCents": 101150,
  "result": null,
  "renewedFromId": null,
  "renewedToId": null,
  "round": null
}
```

`round` is `null` for a classic investment. For a funding round it is
`{ "slotHours": 8, "returnPercent": null, "resultAt": "2026-12-09T23:00:00Z" }`:
`slotHours` is `null` for Low risk; `returnPercent` is the locked percent,
**`null` for High risk until `resultAt` passes**; `resultAt` equals
`maturesAt`. A round investment has no fee, never auto-renews, and
`currentValueCents` stays at `amountCents` until payout.

`result` is `null` until payout, then:

```json
{
  "payoutCents": 101950,
  "profitCents": 2000,
  "transactionFeeCents": 50,
  "endUnitValue": 122.4,
  "paidOutAt": "2026-11-30T15:17:04Z"
}
```

`profitCents` is negative for a loss (for example `-1500`), and
`transactionFeeCents` is `0` then. Otherwise `transactionFeeCents` is **2.5%
of `profitCents`**, rounded down. `payoutCents = amountCents + profitCents −
transactionFeeCents` exactly. How each figure is worked out is in
[../admin/backend-docs/07-investments-payouts.md](../admin/backend-docs/07-investments-payouts.md#how-a-payout-is-worked-out).
