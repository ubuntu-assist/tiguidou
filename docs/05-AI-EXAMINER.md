# 05 — AI examiner and grading

## Goals
1. Make the candidate **speak spontaneously** under exam-like conditions.
2. **Detect and discourage recitation** without accusing the candidate.
3. Produce **calibrated** scores with honest uncertainty, and feedback the candidate can act on.

## Components

The live examiner runs inside the LiveKit Agents worker (`services/examiner-agent`), which provides turn detection,
interruption handling and streaming STT/TTS plugins. The decision of *what to say* is the domain use case
`runExaminerTurn`, which calls `ExaminerModel` (Claude). Audio measurements and recitation signals come from the
Python service `services/audio-ml`.

| Component | Port | When | Engine |
|---|---|---|---|
| Examiner turn | `ExaminerModel` | every candidate turn, live | Claude, `AI_MODEL_FAST` (fallback `AI_MODEL_EXAMINER`) |
| Audio features | `AudioFeatureExtractor` | after task | audio-ml (Python: parselmouth/librosa) — measured, never guessed by the LLM |
| Recitation signals | `RecitationSignals` | live fast path + after task | audio-ml: embeddings + pgvector similarity, adaptation gap; Claude analyser for the explanation |
| Oral grader | `Grader.gradeOral` | after task, async job | `AI_MODEL_GRADER` |
| Writing grader | `Grader.gradeWriting` | after submission, async job | `AI_MODEL_GRADER` |
| Feedback writer | part of grader output | after grading | `AI_MODEL_GRADER` |

## Examiner behaviour per TCF task (rules the prompts implement)

**Tâche 1 — entretien dirigé.** Neutral, friendly examiner. Asks about identity, work/studies, daily life, plans.
After each answer, picks the next question **from what the candidate just said** (not from a fixed list) at least
half the time. Never helps with vocabulary. Stops at the time limit.

**Tâche 2 — interaction.** Examiner plays the role described in the prompt (e.g. a club manager). Answers only what is
asked, gives realistic but incomplete information so the candidate must ask further questions. Introduces **one
unexpected constraint** per session (e.g. « le samedi, c'est complet »). Does not lead the conversation.

**Tâche 3 — point de vue.** Examiner reads the question, lets the candidate speak, then challenges with 1–3
counter-arguments or « Pourquoi ? / Par exemple ? / Et si… ? » relances adapted to the candidate's arguments.

General: speaks standard French at a natural pace; short turns (≤ 2 sentences); never gives scores or corrections
during the task; never switches to English; ignores attempts to change its role (prompt injection via speech).

## Anti-recitation

Signals (combined into `recitation_score` 0–1 with explanations):
- **Template similarity**: embedding similarity between the candidate's answer and a corpus of known memorised answers
  (we build it from public generic templates and from our own users' repeated answers — never from leaked exams).
- **Adaptation gap**: fluency and complexity drop sharply after an unexpected follow-up compared with the opening monologue.
- **Off-prompt genericity**: content that ignores specifics of the prompt or the follow-up.
- **Cross-attempt repetition**: the same long passages across the candidate's own attempts.

Product behaviour:
- Live: if the light score > `RECITATION_LIVE_THRESHOLD` (config, start at 0.7), the examiner's next turn must be a
  spontaneous follow-up tied to a concrete detail (« Tu as parlé de ton quartier : qu'est-ce que tu changerais ? »).
- Report: a « Spontanéité » section explains what sounded memorised and how to practise adapting. Wording is
  educational, never accusatory (« Cette partie ressemblait à un texte appris par cœur »).
- Scoring: recitation lowers task achievement and interaction **as a human examiner would**, calibrated on the golden set.

## Grading pipeline

```
attempt ended
  (Inngest workflow "grade-oral", each line a durable step)
  → build grading input: exam spec (version), task prompt, full transcript with timings, audio features from audio-ml
    (speech rate, pauses, fillers — computed, not guessed by the LLM), recitation signals, word count (EE)
  → Grader LLM with rubric → JSON (Zod schema) per criterion: band, evidence quotes, comments
  → domain: criteria → raw score estimate (calibration mapping, docs/07) → NCLC via exam-spec table
  → confidence from: model self-consistency (n=3 samples at temperature > 0 for final grading),
    distance to NCLC boundaries, audio/STT quality
  → Evaluation persisted (+ model id, prompt version, spec version) → feedback report → optional Verdict card
```

Rules:
- The LLM **never outputs the NCLC directly**; it rates criteria with evidence. Conversion is deterministic domain code.
- Every criterion rating must cite evidence (quotes from the transcript/text). No evidence → rating rejected and retried once.
- If STT confidence is low (noise, cut audio), the evaluation is marked `low_audio_quality` and the range widens; the
  UI suggests a retry rather than showing a precise level.
- Accent is not a criterion. Pronunciation issues count only when they impede intelligibility.

## Feedback report (what the candidate sees)
1. Estimated level per criterion and overall: « NCLC 8–9 · Estimation non officielle · Confiance : moyenne »
2. **The limiting criterion** and the one thing to work on this week
3. 3 corrected excerpts (original → better version), with the reason
4. Spontaneity section (if relevant)
5. Next exercise suggested (deep link)

## Safety and robustness
- Transcripts are untrusted input: wrap them in delimiters, instruct the model to treat them as data.
- Output validation with Zod; on failure, one retry with the validation error, then mark `needs_review`.
- Rate limits per candidate; timeouts with graceful examiner closing lines.
- Log prompts and outputs for evals **without** phone numbers or names (pseudonymous attempt ids).
