# Backend docs: what the investor app needs from the API

The signed-in investor app (`/app`) reads and writes everything through the
API. These files say exactly what each endpoint must answer. They continue the
existing "Vestora — API specification for the backend" (endpoints 1 to 15);
numbers here start at 16.

**Start with [00-rules.md](00-rules.md).** The rules there apply to every
endpoint in every file.

## Files and status

| File | Feature | Endpoints | Status |
| --- | --- | --- | --- |
| [00-rules.md](00-rules.md) | Rules for every endpoint, and how to check a change | | Read first |
| [01-shared-objects.md](01-shared-objects.md) | Enums, `ProductSummary`, `Investment` | | **Needed now** |
| [02-app-shell.md](02-app-shell.md) | Who is signed in, balance chip, bell | 6 (changed), 16, 17 | **Needed now** · frontend built |
| [03-identity-check.md](03-identity-check.md) | Identity check (KYC) | 18 to 23 | **Needed now** · frontend built |
| [04-browse.md](04-browse.md) | Products, companies, watchlist, Home | 24 to 33 | **Needed now** · frontend built |
| [05-wallet.md](05-wallet.md) | Crypto deposits (USDT, USDC), withdrawals, withdrawal addresses, history | 34 to 43 | **Needed now** · frontend built |
| [06-invest.md](06-invest.md) | Estimate, start, cancel, auto-renew | 28, 44 to 46 | **Needed now** · frontend built |
| [07-portfolio.md](07-portfolio.md) | Investments, payouts, timeline | 47 to 50 | **Needed now** · frontend built |
| [08-notifications-account.md](08-notifications-account.md) | Notifications, settings, statements, security, two-step sign-in | 51 to 59 | **Needed now** · frontend built |
| [09-speed-accessibility.md](09-speed-accessibility.md) | Response times, compression, caching, pull to refresh, Watchlist Load more, images, wording, statement PDFs | No new ones (6, 16, 17, 26, 32a, 55 and every text field) | **Needed now** · frontend built |

"Needed now" means the screens are built and waiting for these endpoints.
"Later" files are drafts: the shapes may still change before that step is
built, and this table will say when they are final.

## How the app uses these files

The frontend checks every response against these shapes before it uses it
(the decoders in `src/lib/api/schemas`, named at the top of each file). A
response that doesn't match never reaches the screen: the investor sees a
"didn't load, try again" message, and the website server logs the endpoint
and the exact field, for example:

```
[api contract] GET /wallet/summary $.availableCents: expected integer, got string
```

In a list, one broken item is dropped and logged on its own, and the rest of
the list still shows:

```
[api contract] dropped product: $.data[3].campaign.endsAt: expected ISO 8601 date-time, got missing
```

There is no sample or mock data in the app. What the screen shows is what the
API sent.

## Changing an endpoint

1. Adding a field is always safe ([rule 8](00-rules.md)).
2. Renaming, removing or changing the type of a field: change the feature
   file here first, tell the frontend, and ship both sides together.
3. A new enum value: add it to the feature file and tell the frontend before
   sending it.
