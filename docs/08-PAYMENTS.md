# 08 — Payments (Mobile Money passes)

## Products (configuration in `products` table, seeded from `packages/domain/config/products.yaml`)

| Code | Name (FR) | Duration | Price | Unlocks |
|---|---|---|---|---|
| `PASS_7J` | Pass 7 jours | 7 days | 2 500 XAF / 2 500 XOF | unlimited oral and written practice (fair-use cap), full reports |
| `PASS_30J` | Pass 30 jours | 30 days | TODO (decide after first cohorts) | same + 2 full mock exams |

Prices are hypotheses from the research. Free tier: the diagnostic + 1 oral task with a short report.

## Payment methods
Cameroon: MTN Mobile Money, Orange Money. Côte d'Ivoire: Orange Money, MTN MoMo, Moov Money, Wave. Card as a fallback.
We integrate **one aggregator** that covers these (ADR-0004, Proposed) through the `PaymentProvider` port, using its
**hosted checkout or USSD push**: we never handle PINs or card numbers.

## Flow
```
candidate chooses PASS_7J
 → domain: createOrder(candidate, product) → Payment{status: PENDING, amount, currency, idempotency_key}
 → PaymentProvider.createCheckout → redirect / USSD push to phone
 → provider webhook → verify signature → PaymentProvider.verify (server-to-server status check)
 → domain: confirmPayment(providerRef) — idempotent
     PENDING → SUCCEEDED: create Entitlement(valid_from = now, valid_to = now + duration)
                           if an active pass of the same product exists: extend from its valid_to
     PENDING → FAILED / EXPIRED (no entitlement)
 → candidate sees « Pass activé jusqu'au … » (also sent by SMS/WhatsApp)
```

## Rules (each one has a scenario in `features/paiement-pass.feature`)
- Amounts are integers in the minor unit of the currency (XAF/XOF have no subunit: 2 500 = 2500).
- Webhooks are **idempotent** (unique `provider_ref`); duplicates are acknowledged and ignored.
- Never trust the webhook body alone: confirm by status API before granting.
- Payment pending > 15 min → reconciliation job queries the provider; > 24 h → EXPIRED.
- Entitlement checks happen at task start; a started task can finish after expiry.
- Stacking: buying while active extends the end date, never loses days.
- Refund requests handled manually in v1 (admin action logged); refund revokes remaining entitlement.
- Receipts: in-app receipt with amount, date, reference, product; no fabricated tax info.
- All payment events stored raw (`raw_event`) for audit; access restricted.

## Testing
- Domain + webhook handling via Cucumber with `FakePaymentProvider` (succeed, fail, duplicate webhook, late webhook,
  status mismatch).
- `@contract` tests against the aggregator sandbox, run manually/nightly with sandbox keys.
