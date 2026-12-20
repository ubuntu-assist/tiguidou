# 08 — Payments (Mobile Money passes)

## Products (configuration in `products` table, seeded from `packages/domain/config/products.yaml`)

| Code | Name (FR) | Duration | Price | Unlocks |
|---|---|---|---|---|
| `PASS_7J` | Pass 7 jours | 7 days | 2 500 XAF / 2 500 XOF | oral and written practice within fair use, full reports |
| `PASS_30J` | Pass 30 jours | 30 days | TODO (decide after first cohorts) | same + 2 full mock exams (all four skills, real timings from exam-specs) |

Prices are hypotheses from the research. **Free tier: the diagnostic only** (it already includes a short oral).
The currency comes from the candidate's country: CM → XAF, CI → XOF (docs/01).

**Fair use** (config `FAIR_USE_ORAL_PER_DAY`, `FAIR_USE_WRITING_PER_DAY`): 20 oral tasks and 20 written corrections
per day, per calendar day in the candidate's time zone. At the cap, a new task does not start and the candidate is
told when they can resume; a task in progress always finishes.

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

## Rules (each business rule has a scenario in `features/paiement-pass.feature`, receipts in `features/recus.feature`)
- Amounts are integers in the minor unit of the currency (XAF/XOF have no subunit: 2 500 = 2500).
- Webhooks are **idempotent** (unique `provider_ref`); duplicates are acknowledged and ignored.
- Never trust the webhook body alone: confirm by status API before granting.
- Pending payments: the reconciliation job queries the provider **every 15 min until 24 h**, then marks EXPIRED.
- Entitlement checks happen at task start; a started task can finish after expiry.
- Stacking: buying while active extends the end date, never loses days.
- Refunds are manual in v1 (admin action logged). A refund **removes the refunded pass's duration** from the
  entitlement end date; other stacked passes keep their own days (e.g. active until 11 March from two stacked 7-day
  passes, refund of one → active until 4 March).
- Receipts (feature `recus.feature`): in-app receipt dated at **confirmation** time (when the pass is activated), in
  the candidate's zone, with product, amount shown as « 2 500 FCFA (XAF) » / « 2 500 FCFA (XOF) », and the
  aggregator reference; no fabricated tax info; a refunded payment is marked as refunded.
- Account deletion: receipts disappear from the app; payment records are kept **pseudonymised** for the legal
  retention period (TODO(verify), docs/10), visible only to accounting.
- Failure copy: « Le paiement n'a pas été confirmé. Si ton compte a été débité, ton pass s'activera dès la
  confirmation. Sinon, réessaie ou choisis un autre moyen. Référence : {ref} »
- All timestamps stored in UTC, displayed in the candidate's zone.

Technical requirement (no scenario): all payment events stored raw (`raw_event`) for audit; access restricted.

## Testing
- Domain + webhook handling via Cucumber with `FakePaymentProvider` (succeed, fail, duplicate webhook, late webhook,
  status mismatch, refund).
- `@contract` tests against the aggregator sandbox, run manually/nightly with sandbox keys.
