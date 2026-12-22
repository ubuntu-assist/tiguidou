import { describe, expect, it } from "vitest";

import { paymentId, phoneE164 } from "../builders";
import { FakePaymentProvider } from "./payments";

const request = {
  paymentId: paymentId("payment-1"),
  product: "PASS_7J" as const,
  amount: { amount: 2500, currency: "XAF" as const },
  phone: phoneE164("+237670000001"),
  idempotencyKey: "idem-1",
};

const checkout = async (payments: FakePaymentProvider): Promise<string> => {
  const result = await payments.createCheckout(request);
  if (!result.ok) throw new Error("checkout refused");
  return result.value.providerRef;
};

describe("FakePaymentProvider", () => {
  it("answers the status the test scripted: pending by default, then succeeded or failed", async () => {
    const payments = new FakePaymentProvider();
    const ref = await checkout(payments);
    expect(await payments.verify(ref)).toBe("pending");

    payments.willSucceed();
    expect(await payments.verify(ref)).toBe("succeeded");
    payments.willFail();
    expect(await payments.verify(ref)).toBe("failed");
    expect(payments.checkouts).toEqual([request]);
  });

  it("refuses a checkout when told to", async () => {
    const payments = new FakePaymentProvider().willRefuseCheckout("numéro non éligible");
    expect(await payments.createCheckout(request)).toEqual({
      ok: false,
      error: { kind: "refused", reason: "numéro non éligible" },
    });
  });

  it("signs webhooks it builds and rejects forged ones", async () => {
    const payments = new FakePaymentProvider();
    const ref = await checkout(payments);
    const { rawBody, signature } = payments.webhookFor(ref, "succeeded");

    expect(payments.parseWebhook(rawBody, signature)).toEqual({
      ok: true,
      value: { providerRef: ref, status: "succeeded" },
    });
    expect(payments.parseWebhook(rawBody, "forged")).toEqual({ ok: false, error: { kind: "bad_signature" } });
  });

  it("lets a webhook claim a status the status API contradicts", async () => {
    const payments = new FakePaymentProvider().willFail();
    const ref = await checkout(payments);
    const webhook = payments.webhookFor(ref, "succeeded");

    expect(payments.parseWebhook(webhook.rawBody, webhook.signature)).toMatchObject({
      value: { status: "succeeded" },
    });
    expect(await payments.verify(ref)).toBe("failed");
  });

  it("does not know references it never created", async () => {
    await expect(new FakePaymentProvider().verify("UNKNOWN")).rejects.toThrow(/unknown provider reference/);
  });
});
