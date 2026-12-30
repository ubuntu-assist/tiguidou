import type { OtpMessage, OtpSendError, OtpSender, Result } from "@tiguidou/domain";
import { err } from "@tiguidou/domain";

/**
 * Staging and production until an SMS/WhatsApp provider is chosen (an ADR and the PO's approval, CLAUDE.md §9):
 * every send fails, so sign-in shows « Le code n'a pas pu être envoyé » instead of pretending to send a code.
 */
export class UnconfiguredOtpSender implements OtpSender {
  send(message: OtpMessage): Promise<Result<void, OtpSendError>> {
    console.error(`No ${message.channel} provider configured: sign-in code not sent.`);
    return Promise.resolve(err({ kind: "undeliverable", channel: message.channel }));
  }
}
