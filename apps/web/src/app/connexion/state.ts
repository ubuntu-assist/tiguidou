import type { Country } from "@tiguidou/domain";

export interface SignInState {
  readonly step: "phone" | "code";
  readonly country: Country;
  /** As typed on the first step, in E.164 on the second. */
  readonly phone: string;
  readonly message: string | null;
  /** WhatsApp could not deliver: offer « Recevoir le code par SMS » (never sent automatically). */
  readonly offerSms: boolean;
}

export const INITIAL_SIGN_IN_STATE: SignInState = {
  step: "phone",
  country: "CM",
  phone: "",
  message: null,
  offerSms: false,
};
