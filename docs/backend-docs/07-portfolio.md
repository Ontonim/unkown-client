# Portfolio: investments, payouts, timeline

| | |
| --- | --- |
| Status | Later · frontend Step 6, not started |
| Screens | Portfolio, investment page |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

The `Investment` object is in [01-shared-objects.md](01-shared-objects.md).

| # | Endpoint | Purpose |
| --- | --- | --- |
| 47 | `GET /portfolio/summary` | `{ currency, investedNowCents, currentValueCents, allTimeProfitCents }` |
| 48 | `GET /investments?status=active\|completed\|cancelled&cursor=` | Paged `Investment` list |
| 49 | `GET /investments/{id}` | One `Investment` |
| 50 | `GET /investments/{id}/events` | Timeline: `[{ "type": "invested" \| "started" \| "calculating" \| "paid_out" \| "renewed" \| "cancelled", "at": "…" }]` |
