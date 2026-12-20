# ADR-0011 — Cloudflare R2/CDN, Langfuse, Sentry, OpenTelemetry, PostHog

- Status: Accepted
- Date: 2026-12-20

## Decisions
- **Cloudflare R2** for audio, documents and share cards (S3 API, no egress fees — audio is downloaded often by
  graders and evals); **Cloudflare CDN** in front of the web app (large edge network, incl. Africa). Locally, an
  S3-compatible stand-in in docker compose: **SeaweedFS** (amended 2026-12-20: MinIO, the original choice, no longer
  publishes container images, so it can't be pinned or updated; SeaweedFS is actively released and has an S3 API).
- **Langfuse** for LLM tracing: prompt id/version, model, tokens, cost, latency per call; datasets for evals.
- **OpenTelemetry** traces across web → agent → workflows → audio-ml; **Sentry** for errors (web, mobile, services).
- **PostHog** (EU) for funnels (diagnostic → pass), share tracking, feature flags and pricing experiments.

## Consequences
- Privacy rules for each tool in docs/10 (no phone numbers or names; scrubbing on sensitive routes).
- Cost dashboard per attempt built from Langfuse + LiveKit + STT/TTS usage.
