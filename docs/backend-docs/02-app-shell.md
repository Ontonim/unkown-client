# App shell: who is signed in, balance chip, bell

| | |
| --- | --- |
| Status | **Needed now** · frontend built (Step 1) |
| Screens | Top bar on every screen, Home, Wallet, Account |
| Checked by | `src/lib/api/schemas/account.ts` |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

### 6. `GET /me` (existing, now checked)

Who is signed in. Already in the main spec. The app now checks this shape.
The body can be the user or `{ "user": { ... } }`.

```json
{
  "user": {
    "id": "usr_1",
    "fullName": "Amina Rahman",
    "email": "amina@example.com",
    "kycStatus": "not_started",
    "twoFactorEnabled": false,
    "accountType": "individual",
    "entityName": null,
    "emailVerified": true,
    "phone": "+8801712345678",
    "phoneVerified": true,
    "country": "BD",
    "createdAt": "2026-01-01T00:00:00Z"
  }
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | **yes** | |
| `fullName` | string | **yes** | First word is used in "Hello, Amina" |
| `email` | string | **yes** | |
| `kycStatus` | `"not_started"` · `"pending"` · `"approved"` · `"rejected"` | **yes** | Unknown values show as `"pending"`, so nothing unlocks by mistake |
| `twoFactorEnabled` | boolean | send it | Two-step sign-in ([08-notifications-account.md](08-notifications-account.md), endpoint 57). Shown on Account and Security. Missing reads as `false` |
| `accountType` | `"individual"` · `"institutional"` · `"company"` | send it | Missing reads as `"individual"` |
| `entityName` | string or null | send it | |
| `emailVerified`, `phoneVerified` | boolean | send it | Missing reads as `false` |
| `phone`, `country`, `createdAt` | string | send it | Missing reads as empty |

### 16. `GET /wallet/summary`

The four parts of the balance. Used by the balance chip in the top bar (every
screen), Home and the Wallet tab. **Every field is required**: the app would
rather show an error than a guessed balance.

```json
{
  "currency": "USD",
  "totalCents": 648240,
  "availableCents": 65000,
  "lockedLowRiskCents": 400000,
  "inHighRiskCents": 163240,
  "pendingCents": 20000,
  "unwithdrawnProfitCents": 1990,
  "nextUnlockAt": "2026-12-14T15:17:00Z",
  "nextPayoutAt": "2026-11-30T15:17:00Z"
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `currency` | string, ISO 4217 | Currency of every amount in this response |
| `totalCents` | integer | `available + lockedLowRisk + inHighRisk + pending` |
| `availableCents` | integer | Can be withdrawn or invested now |
| `lockedLowRiskCents` | integer | In Low risk investments until they unlock |
| `inHighRiskCents` | integer | In High risk investments until payout |
| `pendingCents` | integer | Deposits not yet confirmed plus withdrawals not yet sent |
| `unwithdrawnProfitCents` | integer, never below 0 | Net profit not yet withdrawn. The 2.5% withdrawal fee applies to this part |
| `nextUnlockAt` | date-time or null | Earliest Low risk unlock |
| `nextPayoutAt` | date-time or null | Earliest High risk payout |

### 17. `GET /notifications/unread-count`

The number on the bell.

```json
{ "count": 3 }
```

`count` is an integer, `0` when there is nothing unread.
