# Wallet: crypto deposits, withdrawals, withdrawal addresses, history

| | |
| --- | --- |
| Status | Later · frontend Step 4, not started |
| Screens | Wallet, Deposit, Withdraw, History, Withdrawal addresses |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

`GET /wallet/summary` (the four balance parts) is in [02-app-shell.md](02-app-shell.md).

## How money moves on this platform

- **Balances are in US dollars.** Every amount is integer cents with
  `"currency": "USD"` ([rule 1 and 2](00-rules.md)).
- **Money comes in and goes out as stablecoins only: USDT or USDC.** No cards,
  no bank transfers, no bank accounts.
- **1 coin = $1.00.** A deposit of 1,019.90 USDT adds $1,019.90 to the
  balance. Coin amounts with more than two decimals are rounded down to the
  cent; the backend keeps the exact on-chain amount.
- **Networks:** `"TRC20"` (Tron), `"ERC20"` (Ethereum), `"BEP20"` (BNB Smart
  Chain). The backend decides which pairs are open through endpoint 36; the
  app never hard-codes the list.

| Enum | Values | Unknown value in the app |
| --- | --- | --- |
| `asset` | `"USDT"` · `"USDC"` | Option hidden, row in history shows the code as sent |
| `network` | `"TRC20"` · `"ERC20"` · `"BEP20"` | Option hidden, row in history shows the code as sent |
| Address `status` | `"cooling_off"` · `"ready"` | Read as `"cooling_off"` (cannot withdraw) |

## Who does what

**Deposits and withdrawals are settled by webhooks from the crypto payment
provider. The backend developer designs and owns that side**: which provider,
the webhook endpoints, signature checks, retries, matching a payment to an
investor, and when a deposit counts as confirmed. Nothing in this file asks
for a particular webhook design.

The app never talks to the provider and never receives a webhook. It only
reads the result through the endpoints below:

| When the backend's webhook says… | The app sees |
| --- | --- |
| Coins seen for a deposit | A `"deposit"` transaction with status `"pending"`, and `pendingCents` in the summary goes up |
| Deposit confirmed | That transaction becomes `"completed"`, `availableCents` goes up, and a `deposit_received` notification |
| Withdrawal broadcast | The `"withdrawal"` transaction gets its `txHash` and `explorerUrl` |
| Withdrawal confirmed or failed | Status `"completed"` with a `withdrawal_sent` notification, or `"failed"` with `withdrawal_rejected` and the money back in Available |

While the Deposit screen is open, the app asks for `GET /wallet/summary` and
the latest transactions every 15 seconds, and stops when the screen closes.
Everywhere else it relies on notifications.

## Endpoints

| # | Endpoint | Purpose |
| --- | --- | --- |
| 34 | `GET /wallet/transactions?type=&from=&to=&cursor=` | Paged history |
| 35 | `GET /wallet/transactions/{id}` | One transaction |
| 36 | `GET /wallet/deposit-options` | Coins and networks open for deposits and withdrawals, with minimums |
| 37 | `GET /wallet/deposit-address?asset=&network=` | The investor's own deposit address for that coin and network |
| 38 | `GET /wallet/withdrawals/quote?amountCents=&addressId=` | Fees and what arrives, before confirming |
| 39 | `POST /wallet/withdrawals` | `{ amountCents, addressId, quoteId }`, sends an SMS code |
| 40 | `POST /wallet/withdrawals/{id}/confirm` | `{ code }` |
| 41 | `GET /withdrawal-addresses` | Saved withdrawal addresses |
| 42 | `POST /withdrawal-addresses` and `/{id}/confirm` | Add with an SMS code |
| 43 | `DELETE /withdrawal-addresses/{id}` | Remove |

There is no "create deposit" call. A deposit starts when coins arrive at the
address from endpoint 37, and shows in the history (34) as a `"deposit"`
transaction with status `"pending"` until the backend's webhook marks it
confirmed.

### 34, 35. Transaction

```json
{
  "id": "txn_1",
  "type": "deposit",
  "status": "pending",
  "currency": "USD",
  "amountCents": 101990,
  "feeCents": 0,
  "reference": "DEP-10482",
  "investmentId": null,
  "createdAt": "2026-11-30T15:17:04Z",
  "completedAt": null,
  "crypto": {
    "asset": "USDT",
    "network": "TRC20",
    "address": "TXYZ1234abcd5678efgh9012ijkl3456mn",
    "txHash": "a1b2c3d4e5f6…",
    "explorerUrl": "https://tronscan.org/#/transaction/a1b2c3d4e5f6…",
    "confirmations": 12,
    "confirmationsRequired": 20
  }
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `amountCents` | integer | Positive for money in, negative for money out |
| `crypto` | object or null | Set for `"deposit"`, `"withdrawal"` and `"network_fee"`. `null` for the rest (invest, payout, fees) |
| `crypto.address` | string | Deposit: our address it was sent to. Withdrawal: the investor's address it went to |
| `crypto.txHash` | string or null | `null` until the withdrawal is broadcast |
| `crypto.explorerUrl` | string (https) or null | Opens the block explorer. The app shows it as "View on blockchain" |
| `crypto.confirmations`, `crypto.confirmationsRequired` | integer or null | When both are sent, the app shows "12 of 20 confirmations" while pending. Send `null` if the provider doesn't report them; the app then shows "Waiting for the blockchain" |

`type` adds `"network_fee"` to the list in
[01-shared-objects.md](01-shared-objects.md), for the blockchain fee on a
withdrawal when the investor pays it.

### 36. `GET /wallet/deposit-options`

```json
{
  "currency": "USD",
  "options": [
    {
      "asset": "USDT",
      "network": "TRC20",
      "depositsOpen": true,
      "withdrawalsOpen": true,
      "minDepositCents": 1000,
      "minWithdrawalCents": 2000,
      "confirmationsRequired": null,
      "typicalMinutes": 3
    }
  ]
}
```

A pair with `depositsOpen: false` is shown as "Paused" and can't be picked.
`confirmationsRequired` is an integer, or `null` when the provider decides.
`typicalMinutes` feeds "Usually arrives in about 3 minutes".

### 37. `GET /wallet/deposit-address?asset=USDT&network=TRC20`

Created on the first request, the same address every time after that.
How the backend gets the address from the provider is its own design.

```json
{
  "asset": "USDT",
  "network": "TRC20",
  "address": "TXYZ1234abcd5678efgh9012ijkl3456mn",
  "memo": null,
  "minDepositCents": 1000,
  "confirmationsRequired": null
}
```

`memo` is for networks that need a tag. None of today's three do, so it is
always `null` for now; the app shows it with its own copy button when it is set.

### 38. `GET /wallet/withdrawals/quote?amountCents=101990&addressId=wa_1`

```json
{
  "quoteId": "q_1",
  "currency": "USD",
  "amountCents": 101990,
  "profitPartCents": 1990,
  "feeCents": 50,
  "networkFeeCents": 100,
  "receiveCents": 101840,
  "asset": "USDT",
  "network": "TRC20",
  "arrivesBy": "2026-11-30T16:17:00Z",
  "expiresAt": "2026-11-30T15:32:00Z"
}
```

- `feeCents` is 2.5% of `profitPartCents`, rounded half up. Withdrawals take
  the profit part first.
- `networkFeeCents` is the blockchain fee. Send `0` when the platform pays it.
- `receiveCents = amountCents − feeCents − networkFeeCents`. The investor
  receives that many coins (1 coin = $1.00).

### 39, 40. Withdraw

`POST /wallet/withdrawals` with `{ amountCents, addressId, quoteId }` and an
`Idempotency-Key` ([rule 11](00-rules.md)) sends an SMS code. Then
`POST /wallet/withdrawals/{id}/confirm` with `{ code }`.

| Error `code` | When | What the investor sees |
| --- | --- | --- |
| `quote_expired` | Quote older than `expiresAt` | "The fees changed. Check the new amount." The app gets a new quote |
| `address_cooling_off` | Address added less than 24 hours ago | "You can withdraw to this address from 3:17 pm tomorrow. This keeps your money safe." |
| `below_minimum` | Under `minWithdrawalCents` | "The smallest withdrawal is $20.00" |
| `insufficient_funds` | More than Available | "You can withdraw $650.00 now" |

### 41 to 43. Withdrawal addresses

```json
{
  "id": "wa_1",
  "label": "My Trust Wallet",
  "asset": "USDT",
  "network": "TRC20",
  "address": "TXYZ1234abcd5678efgh9012ijkl3456mn",
  "status": "cooling_off",
  "readyAt": "2026-12-01T15:17:00Z",
  "createdAt": "2026-11-30T15:17:00Z"
}
```

`POST /withdrawal-addresses` takes `{ label, asset, network, address }`,
checks the address format for that network and sends an SMS code;
`POST /withdrawal-addresses/{id}/confirm` takes `{ code }`. A new address is
`"cooling_off"` for 24 hours, then `"ready"`.

| Error `code` | When |
| --- | --- |
| `invalid_address` | Not a valid address for that network (`fields.address`) |
| `duplicate_address` | Already saved for this coin and network |

The app also checks the format before sending: TRC20 starts with `T` and is
34 characters; ERC20 and BEP20 are `0x` followed by 40 hex characters.

## Still to agree with the backend

The webhook design itself is the backend developer's; these are only the
answers the app's wording depends on.

1. Who pays the network fee on withdrawals: the investor (`networkFeeCents`
   above 0) or the platform (`0`).
2. A deposit below `minDepositCents`: credited when the total reaches the
   minimum, or returned on request.
3. Coins sent on the wrong network or a coin we don't take: what support can
   recover, so the warning on the Deposit screen can say it plainly.
4. Who holds client money (the custodian) for the `[Custodian]` placeholder
   on the public site.
