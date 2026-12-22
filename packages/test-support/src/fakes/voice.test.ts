import { describe, expect, it } from "vitest";

import { attemptId, candidateId } from "../builders";
import { FakeClock } from "./clock";
import { FakeSpeechToText, FakeTextToSpeech, FakeVoiceRooms } from "./voice";

const attempt = { id: attemptId("attempt-1"), candidateId: candidateId("candidate-1") };

describe("FakeVoiceRooms", () => {
  it("creates a room whose token expires after the TTL on the fake clock", async () => {
    const rooms = new FakeVoiceRooms(new FakeClock(), 15);
    const room = await rooms.createExamRoom(attempt);

    expect(room.roomName).toBe("exam-attempt-1");
    expect(room.expiresAt.toISOString()).toBe("2027-03-01T08:15:00.000Z");
    expect(rooms.created).toHaveLength(1);
  });

  it("can be made unavailable", async () => {
    const rooms = new FakeVoiceRooms(new FakeClock()).willBeUnavailable();
    await expect(rooms.createExamRoom(attempt)).rejects.toThrow(/unavailable/);
  });
});

describe("FakeSpeechToText and FakeTextToSpeech", () => {
  it("hear the scripted utterances and record what is said aloud", async () => {
    const stt = new FakeSpeechToText().willHear("Je voudrais m'inscrire au club.", 0.62);
    expect(await stt.transcribe(new Uint8Array())).toEqual({
      text: "Je voudrais m'inscrire au club.",
      confidence: 0.62,
    });
    await expect(stt.transcribe(new Uint8Array())).rejects.toThrow(/nothing scripted/);

    const tts = new FakeTextToSpeech();
    for await (const chunk of tts.synthesize("Bonjour.")) expect(chunk.byteLength).toBeGreaterThan(0);
    expect(tts.spoken).toEqual(["Bonjour."]);
  });
});
