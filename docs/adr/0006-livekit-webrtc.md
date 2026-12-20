# ADR-0006 — LiveKit (WebRTC) and LiveKit Agents for the real-time examiner

- Status: Accepted (agent language decided by spike in M4)
- Date: 2026-12-20

## Context
Candidates use mobile networks with variable bandwidth, packet loss and jitter. The examiner must handle turn-taking,
interruptions, reconnection and streaming audio both ways, on web and on Android.

## Options considered
1. Home-made WebSocket gateway streaming Opus: full control, but TCP head-of-line blocking stalls audio on lossy
   networks; turn detection, echo cancellation, reconnection and scaling all to build ourselves.
2. **LiveKit (open-source WebRTC SFU) + LiveKit Agents framework**: adaptive audio over UDP, SDKs for web and React
   Native, agent framework with VAD/turn detection, interruptions and STT/LLM/TTS plugins; cloud or self-host.
3. Telephony-style providers: built for phone calls, weaker for in-app web/mobile and costlier at scale.

## Decision
Option 2. LiveKit Cloud at launch; self-hosting remains an option when volume justifies it (same APIs).
Agent worker language: **TypeScript (Agents for Node) by default**, to reuse `packages/domain` directly.
M4 spike: implement TCF tâche 1 with both the Node and Python Agents SDKs; choose Python instead only if turn detection
quality or a required plugin is clearly better there (then the agent calls domain use cases through the BFF API).
The spike also measures the live recitation path (agent → audio-ml embeddings + pgvector, ≤ 150 ms, ADR-0012) and
the examiner's first text token (≤ 550 ms p50, docs/03 latency budget).

## Consequences
- `VoiceRooms` port + fake; tokens short-lived and room-scoped.
- Recording through LiveKit egress to R2 (ADR-0011).
- Network-impairment test profile becomes part of the DoD for voice work.
- Cost per LiveKit minute tracked per attempt.
