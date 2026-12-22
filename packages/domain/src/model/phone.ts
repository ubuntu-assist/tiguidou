import type { Brand } from "./ids";

/** A phone number in E.164 form, e.g. "+237670000000". Normalisation rules come with the auth scenarios. */
export type PhoneE164 = Brand<string, "PhoneE164">;
