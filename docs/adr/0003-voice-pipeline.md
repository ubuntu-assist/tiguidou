# ADR-0003 — Voice pipeline: streaming STT → Claude → streaming TTS (cascade)

- Status: Accepted for the pattern; vendors Proposed (pending benchmark)
- Date: 2026-12-20 (revised)

## Context
The oral examiner needs ≤ 1.5 s p50 response at end of turn, accurate recognition **of African French accents**,
natural French voices, full control over examiner behaviour and grading, and acceptable cost per 12-minute session.

## Options considered
1. Speech-to-speech realtime model: lowest latency, but little control of examiner rules, no clean transcript-first
   grading, single-vendor lock-in.
2. **Cascade STT → LLM → TTS**, run inside LiveKit Agents (ADR-0006), each part a plugin behind a port.
3. Turn-based only (push-to-talk upload): simplest, least exam-like; kept as degraded mode.

## Decision
Option 2 by default, option 3 as automatic fallback. LLM = Claude, model ids via env, no fallback chain:
`AI_MODEL_EXAMINER` for live examiner turns (the fastest model that passes examiner evals), streamed as plain French
text to TTS; `AI_MODEL_GRADER` for all grading (the strongest); `AI_MODEL_FAST` for light tasks (recitation
explanation, diagnostic summary, post-turn classification of examiner turns).

Vendor selection (milestone M4), shortlist 3 STT and 3 TTS vendors that have LiveKit Agents plugins or can be wrapped:
- STT: word error rate on the `accent-fairness` set (CM, CI, SN, CD, FR, QC speakers), gap between groups,
  streaming final latency, price per minute, data-retention terms.
- TTS: naturalness (5 raters, MOS), first-audio latency, price per 1 000 characters.
Report in `evals/voice/report.md`, then this ADR becomes fully Accepted with the names.

## Consequences
- Fakes for SpeechToText/TextToSpeech from day one; contract tests per vendor.
- Swapping a vendor is a config + adapter change, validated by the benchmark and evals.
