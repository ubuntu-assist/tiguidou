# ADR-0004 — Mobile Money through one aggregator

- Status: Proposed (aggregator to choose)
- Date: 2026-12-20

## Context
Candidates pay with MTN MoMo and Orange Money (Cameroon) and Orange, MTN, Moov, Wave (Côte d'Ivoire). Direct operator
integrations are slow to obtain; a licensed aggregator covers several operators with one API.

## Options
Evaluate 2–3 aggregators active in both CEMAC (XAF) and UEMOA (XOF) zones on: coverage of the operators above, fees,
settlement delay and currency, sandbox quality, webhook signatures, status API, USSD push support, KYC requirements
for our company, support responsiveness.

## Decision
Pending. The domain only depends on the `PaymentProvider` port; the first adapter is the chosen aggregator.

## Consequences
- `FakePaymentProvider` covers success, failure, duplicates, late webhooks.
- Company registration and KYC documents needed before production keys.
