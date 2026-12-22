import type {
  OtpChannel,
  OtpMessage,
  OtpSender,
  OtpSendError,
  PhoneE164,
  Result,
  ShareCard,
  ShareCardRenderer,
  WorkflowEvent,
  WorkflowEvents,
} from "@tiguidou/domain";
import { err, ok } from "@tiguidou/domain";

/**
 * Records the codes it "sends".
 *
 *   otp.lastCodeSentTo(phone)
 *   otp.willFailOn("whatsapp");   // WhatsApp undeliverable, SMS still works
 */
export class FakeOtpSender implements OtpSender {
  readonly sent: OtpMessage[] = [];
  readonly #failing = new Set<OtpChannel>();

  willFailOn(channel: OtpChannel): this {
    this.#failing.add(channel);
    return this;
  }

  send(message: OtpMessage): Promise<Result<void, OtpSendError>> {
    if (this.#failing.has(message.channel)) {
      return Promise.resolve(err({ kind: "undeliverable", channel: message.channel }));
    }
    this.sent.push(message);
    return Promise.resolve(ok(undefined));
  }

  lastCodeSentTo(phone: PhoneE164): string | undefined {
    return this.sent.findLast((message) => message.phone === phone)?.code;
  }

  /** Codes received by this phone, oldest first. */
  codesSentTo(phone: PhoneE164): string[] {
    return this.sent.filter((message) => message.phone === phone).map((message) => message.code);
  }
}

/** Records the cards it "renders" and stores them under cards/<slug>.png. */
export class FakeShareCardRenderer implements ShareCardRenderer {
  readonly rendered: ShareCard[] = [];

  render(card: ShareCard): Promise<{ readonly key: string }> {
    this.rendered.push(card);
    return Promise.resolve({ key: `cards/${card.slug}.png` });
  }
}

/**
 * Records emitted events instead of starting workflows.
 *
 *   expect(events.emitted).toContainEqual({ name: "attempt/ended", data: { attemptId } });
 */
export class FakeWorkflowEvents implements WorkflowEvents {
  readonly emitted: WorkflowEvent[] = [];

  emit(event: WorkflowEvent): Promise<void> {
    this.emitted.push(event);
    return Promise.resolve();
  }
}
