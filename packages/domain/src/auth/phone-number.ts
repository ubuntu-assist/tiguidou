import type { Country } from "../model/country";
import type { PhoneE164 } from "../model/phone";
import { err, ok, type Result } from "../result";

export type PhoneNumberError = { readonly kind: "invalid" } | { readonly kind: "unsupported_country" };

export interface NormalisedPhone {
  readonly phone: PhoneE164;
  readonly country: Country;
}

/** Numbering plans of the launch countries (docs/10): country calling code and national significant digits. */
const NUMBERING_PLANS: Readonly<Record<Country, { readonly callingCode: string; readonly digits: number }>> =
  {
    CM: { callingCode: "237", digits: 9 },
    CI: { callingCode: "225", digits: 10 },
  };

/** Spaces of any kind are only visual grouping. */
const SEPARATORS = /[\s\u00A0\u202F]/g;

/**
 * Normalises what the candidate typed, in the country chosen at entry, to E.164 (docs/10).
 */
export function normalisePhoneNumber(
  raw: string,
  country: Country,
): Result<NormalisedPhone, PhoneNumberError> {
  const compact = raw.replace(SEPARATORS, "");
  const plan = NUMBERING_PLANS[country];
  if (!new RegExp(`^\\d{${String(plan.digits)}}$`).test(compact)) return err({ kind: "invalid" });
  return ok({ phone: `+${plan.callingCode}${compact}` as PhoneE164, country });
}
