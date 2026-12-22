import type {
  Checkout,
  CheckoutError,
  CheckoutRequest,
  PaymentProvider,
  ProviderPaymentStatus,
  ProviderWebhook,
  Result,
  WebhookError,
} from "@tiguidou/domain";
import { err, ok } from "@tiguidou/domain";

const FAKE_SIGNING_SECRET = "fake-webhook-secret";

/**
 * A Mobile Money aggregator under test control. The status API (`verify`) answers what the test scripted, which may
 * differ from what a webhook claims (docs/08: never trust the webhook body alone).
 *
 *   payments.willSucceed();                                  // or willFail(), willStayPending()
 *   const { rawBody, signature } = payments.webhookFor(ref, "succeeded");
 *   payments.willRefuseCheckout("numéro non éligible");
 */
export class FakePaymentProvider implements PaymentProvider {
  readonly checkouts: CheckoutRequest[] = [];
  #status: ProviderPaymentStatus = "pending";
  #refusal: string | null = null;
  readonly #refs = new Set<string>();

  willSucceed(): this {
    this.#status = "succeeded";
    return this;
  }

  willFail(): this {
    this.#status = "failed";
    return this;
  }

  willStayPending(): this {
    this.#status = "pending";
    return this;
  }

  willRefuseCheckout(reason: string): this {
    this.#refusal = reason;
    return this;
  }

  createCheckout(request: CheckoutRequest): Promise<Result<Checkout, CheckoutError>> {
    this.checkouts.push(request);
    if (this.#refusal !== null) return Promise.resolve(err({ kind: "refused", reason: this.#refusal }));
    const providerRef = `FAKE-${String(this.checkouts.length).padStart(6, "0")}`;
    this.#refs.add(providerRef);
    return Promise.resolve(ok({ providerRef, redirectUrl: `https://pay.example.test/${providerRef}` }));
  }

  verify(providerRef: string): Promise<ProviderPaymentStatus> {
    if (!this.#refs.has(providerRef)) {
      return Promise.reject(new Error(`FakePaymentProvider: unknown provider reference "${providerRef}"`));
    }
    return Promise.resolve(this.#status);
  }

  /** A correctly signed webhook, as the aggregator would send it. Send it twice to test a duplicate. */
  webhookFor(providerRef: string, status: ProviderPaymentStatus): { rawBody: string; signature: string } {
    const rawBody = JSON.stringify({ providerRef, status });
    return { rawBody, signature: sign(rawBody) };
  }

  parseWebhook(rawBody: string, signature: string): Result<ProviderWebhook, WebhookError> {
    if (signature !== sign(rawBody)) return err({ kind: "bad_signature" });
    try {
      const body = JSON.parse(rawBody) as Partial<ProviderWebhook>;
      if (typeof body.providerRef !== "string" || !isStatus(body.status)) return err({ kind: "malformed" });
      return ok({ providerRef: body.providerRef, status: body.status });
    } catch {
      return err({ kind: "malformed" });
    }
  }
}

function sign(rawBody: string): string {
  return `${FAKE_SIGNING_SECRET}:${String(rawBody.length)}:${rawBody}`;
}

function isStatus(value: unknown): value is ProviderPaymentStatus {
  return value === "pending" || value === "succeeded" || value === "failed";
}
