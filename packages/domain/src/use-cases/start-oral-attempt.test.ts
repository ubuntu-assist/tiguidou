import { describe, expect, it } from "vitest";

import type { CandidateId } from "../model/ids";
import type { Consent } from "../model/consent";
import type { ConsentRepository } from "../ports/repositories";
import type { ExamRoom, VoiceRooms } from "../ports/voice";
import { startOralAttempt } from "./start-oral-attempt";

const aicha = "candidate-1" as CandidateId;

function setup(consents: Consent[]) {
  const rooms: string[] = [];
  const consentRepository: ConsentRepository = {
    findActive: (candidateId, kind) =>
      Promise.resolve(
        consents.find((c) => c.candidateId === candidateId && c.kind === kind && c.revokedAt === null) ??
          null,
      ),
    save: () => Promise.resolve(),
  };
  const voiceRooms: VoiceRooms = {
    createExamRoom: (attempt) => {
      rooms.push(attempt.id);
      const room: ExamRoom = { roomName: `exam-${attempt.id}`, candidateToken: "t", expiresAt: new Date(0) };
      return Promise.resolve(room);
    },
  };
  const start = startOralAttempt({
    consents: consentRepository,
    voiceRooms,
    ids: { next: () => "attempt-1" },
  });
  return { start, rooms };
}

const voiceConsent = (revokedAt: Date | null = null): Consent => ({
  candidateId: aicha,
  kind: "voice_recording",
  textVersion: "voice_recording.v1",
  grantedAt: new Date("2027-02-01T09:00:00Z"),
  revokedAt,
});

describe("startOralAttempt", () => {
  it("asks for the voice consent, with its retention, before any recording", async () => {
    const { start, rooms } = setup([]);

    const result = await start({ candidateId: aicha });

    expect(result).toMatchObject({
      kind: "consent_required",
      consent: { version: "voice_recording.v1", retention: { days: 90 } },
    });
    expect(result.kind === "consent_required" && result.consent.text).toContain("conservé 90 jours");
    expect(rooms).toEqual([]);
  });

  it("starts without asking again once the consent was accepted", async () => {
    const { start, rooms } = setup([voiceConsent()]);

    expect(await start({ candidateId: aicha })).toMatchObject({ kind: "started", attemptId: "attempt-1" });
    expect(rooms).toEqual(["attempt-1"]);
  });

  it("asks again after the consent was revoked", async () => {
    const { start, rooms } = setup([voiceConsent(new Date("2027-02-10T09:00:00Z"))]);

    expect((await start({ candidateId: aicha })).kind).toBe("consent_required");
    expect(rooms).toEqual([]);
  });
});
