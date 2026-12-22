import type { PaymentId } from "../model/ids";
import type { Money } from "../model/money";
import type { ProductCode } from "../model/payment";
import type { PhoneE164 } from "../model/phone";
import type { Result } from "../result";

export interface CheckoutRequest {
  readonly paymentId: PaymentId;
  readonly product: ProductCode;
  readonly amount: Money;
  readonly phone: PhoneE164;
  readonly idempotencyKey: string;
}

/** Hosted checkout or USSD push: we never see PINs or card numbers (docs/08). */
export interface Checkout {
  readonly providerRef: string;
  readonly redirectUrl: string | null;
}

export type ProviderPaymentStatus = "pending" | "succeeded" | "failed";

export interface ProviderWebhook {
  readonly providerRef: string;
  readonly status: ProviderPaymentStatus;
}

export type CheckoutError = { readonly kind: "refused"; readonly reason: string };
export type WebhookError = { readonly kind: "bad_signature" } | { readonly kind: "malformed" };

/** One Mobile Money aggregator behind this port (ADR-0004). */
export interface PaymentProvider {
  createCheckout(request: CheckoutRequest): Promise<Result<Checkout, CheckoutError>>;
  /** Server-to-server status check: the webhook body alone is never trusted. */
  verify(providerRef: string): Promise<ProviderPaymentStatus>;
  parseWebhook(rawBody: string, signature: string): Result<ProviderWebhook, WebhookError>;
}
