# Notifications and account

| | |
| --- | --- |
| Status | Later · frontend Step 7, not started |
| Screens | Notifications, Account settings, Statements, Security |
| Rules | Every endpoint here follows [00-rules.md](00-rules.md) |

| # | Endpoint | Purpose |
| --- | --- | --- |
| 51 | `GET /notifications?cursor=` | Paged list (below) |
| 52 | `POST /notifications/read` | `{ "ids": [...] }` or `{ "all": true }` |
| 53 | `GET /me/notification-settings` and `PUT` | `{ email: {...}, push: {...} }` per notification type |
| 54 | `GET /statements` | `[{ id, period: "2026-11", kind: "monthly" \| "yearly", readyAt }]` |
| 55 | `GET /statements/{id}/download` | `{ url, expiresAt }` |
| 56 | `GET /me/devices` and `DELETE /me/devices/{id}` | Signed-in devices |
| 57 | `POST /me/2fa/setup`, `/confirm`, `/disable` | Two-step sign-in |
| 58 | `PUT /me/password` | `{ currentPassword, newPassword }` |

Notification:

```json
{
  "id": "ntf_1",
  "type": "payout",
  "title": "Premium tea blend paid out $1,019.90",
  "body": "Profit $20.00, fee $0.10.",
  "createdAt": "2026-11-30T15:17:05Z",
  "readAt": null,
  "link": { "kind": "investment", "id": "inv_8f2c" }
}
```

`type`: `kyc_approved` · `kyc_rejected` · `deposit_received` · `payout` ·
`renewed` · `unlocked` · `withdrawal_sent` · `withdrawal_rejected` ·
`closing_soon` · `company_update` · `new_device`.
`link.kind`: `product` · `investment` · `transaction` · `kyc` · `security` ·
`none`. The app opens the screen for `link`, never Home.
