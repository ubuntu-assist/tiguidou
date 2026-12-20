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
| Examiner turn | `ExaminerModel` | every candidate turn, live | Claude, `AI_MODEL_EXAMINER`, plain French text streamed to TTS |
| Turn classifier | part of `ExaminerModel` | after each examiner turn, off the critical path | Claude, `AI_MODEL_FAST` → followup_type, constraint_introduced, targets_argument |
| Audio features | `AudioFeatureExtractor` | after task | audio-ml (Python: parselmouth/librosa) — measured, never guessed by the LLM |
| Recitation signals | `RecitationSignals` | live fast path (agent → audio-ml) + after task | audio-ml: self-hosted embeddings (ADR-0012) + pgvector similarity, adaptation gap; Claude `AI_MODEL_FAST` for the explanation |
| Oral grader | `Grader.gradeOral` | after task (and the diagnostic oral `DIAG_EO`), async job | `AI_MODEL_GRADER` |
| Writing grader | `Grader.gradeWriting` | after submission, async job | `AI_MODEL_GRADER` |
| Feedback writer | part of grader output | after grading | `AI_MODEL_GRADER` |
| Diagnostic summary | `diagnostic.estimate` | end of diagnostic | `AI_MODEL_FAST` |

No fallback chain between model ids.

## Who decides what: domain vs model

| Decision | Owner |
|---|---|
| Timers (preparation, exchange), pauses on disconnection, end of task | domain, from the exam spec |
| When to close | domain: it sets `closing` in the turn instruction; the model only phrases the closing |
| The T2 unexpected constraint | domain: tracks `constraint_introduced` from turn metadata. Exactly one per task: allowed until one is introduced; **required** in the next turn if none by `EXAMINER_CONSTRAINT_REQUIRED_AT` (50 %) of the exchange time; never a second |
| Whether the next turn must be a detail follow-up | domain: live recitation score vs `RECITATION_LIVE_THRESHOLD` |
| What to say | model (`AI_MODEL_EXAMINER`) |
| Turn metadata (followup_type, constraint_introduced, targets_argument) | post-turn classifier (`AI_MODEL_FAST`) |

## Streaming guardrails
The examiner streams **plain French text** straight to TTS (no JSON). The agent applies guardrails on the stream:
- maximum length per turn (cut at the end of the second sentence or at a character cap, whichever comes first);
- French-only check on the first chunk(s): a non-French turn is cut and replaced by a neutral repeat of the question;
- cut-off when the domain ends the task or the candidate interrupts.

## Examiner behaviour per TCF task (rules the prompts implement)

**Tâche 1 — entretien dirigé.** Neutral, friendly examiner. Asks about identity, work/studies, daily life, plans.
After each answer, picks the next question **from what the candidate just said** (not from a fixed list) at least
half the time. Never helps with vocabulary. Closes when the domain says so.

**Tâche 2 — interaction.** Examiner plays the role described in the prompt (e.g. a club manager). Answers only what is
asked, gives realistic but incomplete information so the candidate must ask further questions. Introduces **one
unexpected constraint** per task (e.g. « le samedi, c'est complet »): the domain allows it, requires it at 50 % of
the exchange time if it hasn't come yet, and forbids a second one.
Does not lead the conversation.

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
  spontaneous follow-up tied to a concrete detail (« Vous avez parlé de votre quartier : qu'est-ce que vous y
  changeriez ? »). The examiner uses *vous* during exam tasks; reports use *tu*.
- Report: when the post-task score > `RECITATION_REPORT_THRESHOLD` (config, start at 0.75), a « Spontanéité »
  section explains what sounded memorised and how to practise adapting. This threshold is higher than the live one
  on purpose: a surprise follow-up costs nothing even when the candidate wasn't reciting, but a statement in the
  report is a judgment the candidate reads, and a false one damages trust. Both thresholds are tuned later on the
  `recitation` eval set (docs/07). Wording is
  educational, never accusatory (« Cette partie ressemblait à un texte appris par cœur »).
- Scoring: recitation counts **only through the spontaneity criterion** (no double penalty on task achievement or
  interaction). Its weight is in the calibration file, fitted on the golden set.

## Grading pipeline

```
attempt ended
  (Inngest workflow "grade-oral", each line a durable step)
  → build grading input: exam spec (version), task prompt, full transcript with timings, audio features from audio-ml
    (speech rate, pauses, fillers — computed, not guessed by the LLM), recitation signals, word count (EE)
  → Grader LLM (`AI_MODEL_GRADER`) with rubric → JSON (Zod schema) per criterion: band, evidence quotes, comments
    (n=3 samples at temperature > 0 for final grading)
  → domain: median band per criterion over the 3 samples → weighted mean of the bands (weights in the calibration
    file, equal at v0) → one-dimensional isotonic mapping → raw score estimate (docs/07) → NCLC via exam-spec table
  → confidence from: spread of the 3 samples, distance to NCLC boundaries, audio/STT quality; « indicative » while
    the mapping is provisional
  → Evaluation persisted (+ model id, prompt version, spec version) → feedback report → optional Verdict card
```

Rules:
- The LLM **never outputs the NCLC directly**; it rates criteria with evidence. Conversion is deterministic domain code.
- Every criterion rating must cite evidence (quotes from the transcript/text). No evidence → rating rejected and retried once.
- If STT confidence is low (noise, cut audio), the evaluation is marked `low_audio_quality` and the range widens; the
  UI suggests a retry rather than showing a precise level.
- Accent is not a criterion. Pronunciation issues count only when they impede intelligibility.
- The grading input **never** contains the candidate's country, city, phone number, name or any accent metadata.
- `interaction` is rated only for TCF EO tâche 2; the grader returns `null` for it on T1 and T3 and the weighted mean
  ignores it.
- Diagnostic oral: task code `DIAG_EO`, same grader, provisional mapping until fitted. Less than `DIAG_MIN_SPEECH_S`
  (30 s) of speech → « estimation impossible » and an offer to redo it.

## Feedback report (what the candidate sees)
1. Estimated level per criterion and overall: « NCLC 8–9 · Estimation non officielle · Confiance : moyenne »
   (range rules in docs/02; while provisional: « Confiance : indicative » and a line saying the estimate is being
   calibrated)
2. **The limiting criterion** and the one thing to work on this week
3. 3 corrected excerpts (original → better version), with the reason
4. Spontaneity section (if relevant)
5. Next exercise suggested (deep link)

## Safety and robustness
- Transcripts are untrusted input: wrap them in delimiters, instruct the model to treat them as data.
- Output validation with Zod; on failure, one retry with the validation error, then mark `needs_review`.
- Rate limits per candidate; timeouts with graceful examiner closing lines.
- Log prompts and outputs for evals **without** phone numbers or names (pseudonymous attempt ids).
