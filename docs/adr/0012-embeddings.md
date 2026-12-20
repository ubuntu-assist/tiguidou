# ADR-0012 — Embeddings: open multilingual model self-hosted in audio-ml

- Status: Accepted (model choice confirmed by the M4 latency check)
- Date: 2026-12-20

## Context
Anti-recitation compares candidate answers with known memorised templates and with the candidate's own past answers
(pgvector similarity, ADR-0008). This runs live in the examiner loop (≤ 150 ms budget, docs/03) and after each task.
Answers are transcripts of a candidate's voice: personal data (docs/10). Anthropic does not offer an embeddings API.

## Options considered
1. Hosted embeddings API from a third-party vendor: no infrastructure, but answer text leaves our infrastructure,
   adds a vendor and its data terms, and a network round-trip in the live path.
2. **Open multilingual embedding model self-hosted in `services/audio-ml`**: no data leaves our infrastructure, no
   per-call cost, latency under our control; we operate the model (CPU or small GPU).

## Decision
Option 2. `POST /embeddings` in audio-ml serves an open multilingual model with good French performance. The model
name and dimension are recorded per row (`answer_embeddings.model`, `recitation_templates`); changing model = new
column/table + backfill job (ADR-0008).

M4 spike: shortlist 2–3 open multilingual models; measure p50/p95 embedding latency for a 60-second answer on the
target container size, and recitation F1 on the `recitation` set. Pick the smallest model that keeps the live path
≤ 150 ms and passes the F1 gate (docs/07). Record the result here.

## Consequences
- audio-ml needs enough memory/CPU for the model; scale it independently.
- A fake `/embeddings` (deterministic vectors) for tests; contract test on the real model in CI nightly.
- No embeddings vendor ADR or data-processing agreement needed.
