# ADR-0007 — A Python service for audio analysis, recitation signals and calibration

- Status: Accepted
- Date: 2026-12-20

## Context
Grading quality depends on measured audio features (speech rate, articulation rate, pauses, fillers), similarity
search, statistics (isotonic regression, kappa, bias analysis). Python's ecosystem (parselmouth/Praat, librosa,
numpy, scikit-learn, scipy) has no real TypeScript equivalent.

## Decision
`services/audio-ml`: Python 3.12, FastAPI, Pydantic, uv, ruff, pyright, pytest + pytest-bdd.
- It returns **signals and measurements**; it never makes product decisions (TS domain does).
- Calibration: Python **fits** mappings offline and exports versioned JSON; the TS domain **applies** them.
- Contract: FastAPI's OpenAPI schema → `packages/contracts` generated TS client (`pnpm contracts:gen`); CI fails if
  the generated client is out of date.
- Evals (`evals/`) are Python and share code with the service.
- Embeddings are computed in this service with a self-hosted open model (ADR-0012).

## Consequences
- Two languages in the repo; CLAUDE.md documents both toolchains.
- `@py` tag binds scenarios in Python.
- The service is stateless; scales independently of the product backend.
