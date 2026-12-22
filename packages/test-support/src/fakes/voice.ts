import type {
  AttemptId,
  CandidateId,
  Clock,
  ExamRoom,
  SpeechToText,
  SpeechTranscript,
  TextToSpeech,
  VoiceRooms,
} from "@tiguidou/domain";

/**
 * Creates predictable rooms ("exam-<attempt id>") whose token expires after `tokenTtlMinutes` on the given clock.
 *
 *   const rooms = new FakeVoiceRooms(clock);
 *   rooms.willBeUnavailable();   // LiveKit down: createExamRoom rejects
 */
export class FakeVoiceRooms implements VoiceRooms {
  readonly created: ExamRoom[] = [];
  #unavailable = false;

  constructor(
    private readonly clock: Clock,
    private readonly tokenTtlMinutes = 15,
  ) {}

  willBeUnavailable(): this {
    this.#unavailable = true;
    return this;
  }

  createExamRoom(attempt: { readonly id: AttemptId; readonly candidateId: CandidateId }): Promise<ExamRoom> {
    if (this.#unavailable) return Promise.reject(new Error("FakeVoiceRooms: unavailable"));
    const room: ExamRoom = {
      roomName: `exam-${attempt.id}`,
      candidateToken: `token-${attempt.id}-${attempt.candidateId}`,
      expiresAt: new Date(this.clock.now().getTime() + this.tokenTtlMinutes * 60_000),
    };
    this.created.push(room);
    return Promise.resolve(room);
  }
}

/**
 * Hears the scripted utterances in order.
 *
 *   stt.willHear("Je voudrais m'inscrire au club.", 0.62);
 */
export class FakeSpeechToText implements SpeechToText {
  readonly received: Uint8Array[] = [];
  readonly #utterances: SpeechTranscript[] = [];

  willHear(text: string, confidence = 0.95): this {
    this.#utterances.push({ text, confidence });
    return this;
  }

  transcribe(audio: Uint8Array): Promise<SpeechTranscript> {
    this.received.push(audio);
    const utterance = this.#utterances.shift();
    if (utterance === undefined) {
      return Promise.reject(new Error("FakeSpeechToText: nothing scripted. Call stt.willHear(...) first."));
    }
    return Promise.resolve(utterance);
  }
}

/** Records what was said aloud; the "audio" is the UTF-8 text. */
export class FakeTextToSpeech implements TextToSpeech {
  readonly spoken: string[] = [];

  async *synthesize(text: string): AsyncIterable<Uint8Array> {
    this.spoken.push(text);
    await Promise.resolve();
    yield new TextEncoder().encode(text);
  }
}
