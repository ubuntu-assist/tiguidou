import { describe, expect, it } from "vitest";

import { attemptId, phoneE164 } from "../builders";
import { FakeOtpSender, FakeShareCardRenderer, FakeWorkflowEvents } from "./messaging";

describe("FakeOtpSender", () => {
  const phone = phoneE164("+237670000001");

  it("records the codes it sends", async () => {
    const otp = new FakeOtpSender();
    await otp.send({ phone, code: "111111", channel: "sms", text: "code 111111" });
    await otp.send({ phone, code: "222222", channel: "whatsapp", text: "code 222222" });

    expect(otp.lastCodeSentTo(phone)).toBe("222222");
    expect(otp.lastCodeSentTo(phoneE164("+2250700000001"))).toBeUndefined();
  });

  it("fails on a channel when told to", async () => {
    const otp = new FakeOtpSender().willFailOn("whatsapp");

    expect(await otp.send({ phone, code: "111111", channel: "whatsapp", text: "code 111111" })).toEqual({
      ok: false,
      error: { kind: "undeliverable", channel: "whatsapp" },
    });
    expect((await otp.send({ phone, code: "111111", channel: "sms", text: "code 111111" })).ok).toBe(true);
    expect(otp.sent).toHaveLength(1);
  });
});

describe("FakeShareCardRenderer", () => {
  it("records the cards and returns their storage key", async () => {
    const cards = new FakeShareCardRenderer();
    const card = {
      slug: "abc123",
      headline: "C'est tiguidou !",
      skill: "EO" as const,
      nclcRange: { min: 9, max: 10 } as const,
      firstName: null,
    };

    expect(await cards.render(card)).toEqual({ key: "cards/abc123.png" });
    expect(cards.rendered).toEqual([card]);
  });
});

describe("FakeWorkflowEvents", () => {
  it("records emitted events", async () => {
    const events = new FakeWorkflowEvents();
    await events.emit({ name: "attempt/ended", data: { attemptId: attemptId("attempt-1") } });

    expect(events.emitted).toEqual([{ name: "attempt/ended", data: { attemptId: "attempt-1" } }]);
  });
});
