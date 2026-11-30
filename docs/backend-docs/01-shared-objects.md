# Shared objects

| | |
| --- | --- |
| Status | Needed now (used by Browse and Home) |
| Screens | Product cards, Home, Portfolio |
| Checked by | `src/lib/api/schemas/browse.ts and src/lib/api/schemas/investment.ts` |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

These objects appear in several feature files. The fields are the same everywhere.

These appear in several endpoints below. Same fields everywhere.

### Money and plan enums

| Name | Values |
| --- | --- |
| `plan` | `"high_risk"` · `"low_risk"` |
| `lockDays` | `1` for High risk (24 hours) · `7` or `15` for Low risk |
| Investment `status` | `"active"` · `"calculating"` · `"paid_out"` · `"cancelled"` |
| Campaign `status` | `"scheduled"` · `"live"` · `"fully_funded"` · `"closed"` · `"completed"` |
| Estimate `basis` | `"history_90d"` · `"company_forecast"` |
| Transaction `type` | `"deposit"` · `"withdrawal"` · `"invest"` · `"invest_cancel"` · `"payout"` · `"transaction_fee"` · `"withdrawal_fee"` · `"network_fee"` |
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
  "renewedToId": null
}
```

`result` is `null` until payout, then:

```json
{
  "payoutCents": 101990,
  "profitCents": 2000,
  "transactionFeeCents": 10,
  "endUnitValue": 122.4,
  "paidOutAt": "2026-11-30T15:17:04Z"
}
```

`profitCents` is negative for a loss (for example `-1500`), and
`transactionFeeCents` is `0` then.
