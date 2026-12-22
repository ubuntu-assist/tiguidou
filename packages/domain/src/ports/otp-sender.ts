import type { PhoneE164 } from "../model/phone";
import type { Result } from "../result";

export type OtpChannel = "sms" | "whatsapp";

export interface OtpMessage {
  readonly phone: PhoneE164;
  readonly code: string;
  readonly channel: OtpChannel;
}

export type OtpSendError = { readonly kind: "undeliverable"; readonly channel: OtpChannel };

export interface OtpSender {
  send(message: OtpMessage): Promise<Result<void, OtpSendError>>;
}
