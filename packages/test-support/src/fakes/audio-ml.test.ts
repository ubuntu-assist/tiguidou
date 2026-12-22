import { describe, expect, it } from "vitest";

import { attemptId, candidateId } from "../builders";
import { FakeAudioFeatureExtractor, FakeRecitationSignals } from "./audio-ml";

describe("FakeAudioFeatureExtractor", () => {
  it("returns typical measures, or the scripted ones", async () => {
    const audio = new FakeAudioFeatureExtractor();
    expect(await audio.extract(attemptId("attempt-1"))).toMatchObject({ ok: true, value: { quality: "ok" } });

    audio.willMeasure({ speechRate: 2.8, quality: "low" });
    expect(await audio.extract(attemptId("attempt-1"))).toMatchObject({
      ok: true,
      value: { speechRate: 2.8, quality: "low", pauseRatio: 0.15 },
    });
    expect(audio.requested).toHaveLength(2);
  });

  it("reports a missing recording", async () => {
    const audio = new FakeAudioFeatureExtractor().willFindNoAudio();
    expect(await audio.extract(attemptId("attempt-1"))).toEqual({ ok: false, error: { kind: "no_audio" } });
  });
});

describe("FakeRecitationSignals", () => {
  const turn = (seq: number) => ({
    attemptId: attemptId("attempt-1"),
    candidateId: candidateId("candidate-1"),
    seq,
    text: "…",
  });

  it("uses the live scores in order, then repeats the last one; 0 by default", async () => {
    const recitation = new FakeRecitationSignals();
    expect((await recitation.live(turn(1))).score).toBe(0);

    recitation.willScoreLive(0.2, 0.85);
    const scores = [];
    for (const seq of [2, 3, 4]) scores.push((await recitation.live(turn(seq))).score);
    expect(scores).toEqual([0.2, 0.85, 0.85]);
    expect(recitation.liveTurns.map((t) => t.seq)).toEqual([1, 2, 3, 4]);
  });

  it("returns the scripted full analysis", async () => {
    const recitation = new FakeRecitationSignals().willScoreFull(0.8, ["Réponse proche d'un modèle connu"]);
    expect(await recitation.full()).toMatchObject({
      score: 0.8,
      explanations: ["Réponse proche d'un modèle connu"],
    });
  });
});
