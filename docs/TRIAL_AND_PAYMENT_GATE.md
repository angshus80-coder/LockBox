# LockBox 14-Day Trial And Payment Gate

LockBox now starts each company on a 14-day trial.

## Trial Identity

The first admin setup requires:

- Admin email.
- Billing phone number.
- Company name.
- Strong admin password.

The server stores the email and phone number on the company billing record. These values are unique across companies when multi-company deployment is enabled.

Important limitation: software alone cannot fully stop a person from using a new email or phone number. For public selling, connect email verification, SMS verification, and a payment provider customer ID.

## Expiry Behavior

After the trial expires:

- Protected admin APIs return `402 Payment Required`.
- Device creation and policy updates are blocked.
- Agent policy fetch returns a safe reset policy:
  - USB `ALLOW`
  - clipboard `ALLOW`
  - no blocked websites
  - file monitoring off
- Billing status remains available at `GET /api/billing/status`.

## Payment Activation

Set:

```text
BILLING_WEBHOOK_SECRET=<strong secret>
```

When payment succeeds, the billing system calls:

```text
POST /api/billing/webhook/payment-confirmed
X-LockBox-Billing-Secret: <secret>
Content-Type: application/json

{
  "companyId": "default-company",
  "billingEmail": "owner@example.com",
  "billingPhone": "+15551234567",
  "paidUntil": "2026-06-14T00:00:00.000Z"
}
```

If `paidUntil` is omitted, the server grants 30 days from payment confirmation.
