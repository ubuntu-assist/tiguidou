import { describe, expect, it } from "vitest";

import {
  aCandidate,
  anAttempt,
  anEntitlement,
  anEvaluation,
  aPayment,
  attemptId,
  candidateId,
  phoneE164,
} from "../builders";
import {
  InMemoryAttemptRepository,
  InMemoryCandidateRepository,
  InMemoryConsentRepository,
  InMemoryEntitlementRepository,
  InMemoryEvaluationRepository,
  InMemoryPaymentRepository,
} from "./repositories";

describe("in-memory repositories", () => {
  it("find candidates by id and by phone", async () => {
    const candidates = new InMemoryCandidateRepository();
    await candidates.save(
      aCandidate({ id: candidateId("c-1"), phone: phoneE164("+2250700000001"), country: "CI" }),
    );

    expect((await candidates.findById(candidateId("c-1")))?.country).toBe("CI");
    expect((await candidates.findByPhone(phoneE164("+2250700000001")))?.id).toBe("c-1");
    expect(await candidates.findByPhone(phoneE164("+237670000009"))).toBeNull();
  });

  it("replace a row saved again with the same id", async () => {
    const attempts = new InMemoryAttemptRepository();
    await attempts.save(anAttempt());
    await attempts.save(anAttempt({ status: "ended" }));

    expect(attempts.all()).toHaveLength(1);
    expect((await attempts.findById(attemptId("attempt-1")))?.status).toBe("ended");
  });

  it("never share objects with the caller, like a real database", async () => {
    const candidates = new InMemoryCandidateRepository();
    const candidate = { ...aCandidate(), displayName: "Aïcha" };
    await candidates.save(candidate);
    candidate.displayName = "changed after save";

    const stored = await candidates.findById(candidate.id);
    expect(stored?.displayName).toBe("Aïcha");
    expect(stored?.createdAt).toBeInstanceOf(Date);
  });

  it("list a candidate's attempts, entitlements and payments", async () => {
    const attempts = new InMemoryAttemptRepository();
    const entitlements = new InMemoryEntitlementRepository();
    const payments = new InMemoryPaymentRepository();
    const other = candidateId("someone-else");
    await attempts.save(anAttempt());
    await attempts.save(anAttempt({ id: attemptId("attempt-2"), candidateId: other }));
    await entitlements.save(anEntitlement());
    await payments.save(aPayment());

    expect(await attempts.listByCandidate(candidateId("candidate-1"))).toHaveLength(1);
    expect(await entitlements.listByCandidate(candidateId("candidate-1"))).toHaveLength(1);
    expect(await payments.listByCandidate(other)).toHaveLength(0);
  });

  it("find a payment by its provider reference and an evaluation by its attempt", async () => {
    const payments = new InMemoryPaymentRepository();
    const evaluations = new InMemoryEvaluationRepository();
    await payments.save(aPayment({ providerRef: "FAKE-000001" }));
    await evaluations.save(anEvaluation());

    expect((await payments.findByProviderRef("FAKE-000001"))?.amount).toEqual({
      amount: 2500,
      currency: "XAF",
    });
    expect(await payments.findByProviderRef("unknown")).toBeNull();
    expect((await evaluations.findByAttempt(attemptId("attempt-1")))?.nclcRange).toEqual({ min: 8, max: 9 });
  });

  it("find the active consent of a kind; a revoked one is no longer active", async () => {
    const consents = new InMemoryConsentRepository();
    const grantedAt = new Date("2027-02-01T09:00:00Z");
    const consent = {
      candidateId: candidateId("candidate-1"),
      kind: "voice_recording" as const,
      textVersion: "voice_recording.v1",
      grantedAt,
      revokedAt: null,
    };
    await consents.save(consent);
    expect((await consents.findActive(candidateId("candidate-1"), "voice_recording"))?.textVersion).toBe(
      "voice_recording.v1",
    );
    expect(await consents.findActive(candidateId("candidate-1"), "marketing")).toBeNull();

    await consents.save({ ...consent, revokedAt: new Date("2027-02-10T09:00:00Z") });
    expect(await consents.findActive(candidateId("candidate-1"), "voice_recording")).toBeNull();
    expect(consents.all()).toHaveLength(1);
  });
});
