import type { Country } from "../model/country";
import type { PhoneE164 } from "../model/phone";
import { err, ok, type Result } from "../result";

export type PhoneNumberError = { readonly kind: "invalid" } | { readonly kind: "unsupported_country" };

export interface NormalisedPhone {
  readonly phone: PhoneE164;
  readonly country: Country;
}

interface NumberingPlan {
  readonly callingCode: string;
  /** National significant digits. */
  readonly digits: number;
}

/** Numbering plans of the launch countries (docs/10). */
const NUMBERING_PLANS: Readonly<Record<Country, NumberingPlan>> = {
  CM: { callingCode: "237", digits: 9 },
  CI: { callingCode: "225", digits: 10 },
};

/** Spaces of any kind, dots and dashes are only visual grouping. */
const SEPARATORS = /[\s\u00A0\u202F.-]/g;
/** "+" or "00" starts an international number. */
const INTERNATIONAL_PREFIX = /^(?:\+|00)/;

/**
 * Normalises what the candidate typed to E.164 (docs/10): a national number in the country chosen at entry, or
 * an international one with "+" or "00" and the calling code of a launch country.
 */
export function normalisePhoneNumber(
  raw: string,
  country: Country,
): Result<NormalisedPhone, PhoneNumberError> {
  const compact = raw.replace(SEPARATORS, "");
  if (!INTERNATIONAL_PREFIX.test(compact)) return withPlan(country, compact);
  const international = compact.replace(INTERNATIONAL_PREFIX, "");
  for (const [planCountry, plan] of Object.entries(NUMBERING_PLANS) as [Country, NumberingPlan][]) {
    if (international.startsWith(plan.callingCode)) {
      return withPlan(planCountry, international.slice(plan.callingCode.length));
    }
  }
  // A well-formed international number from another country (E.164: at most 15 digits).
  return /^\d{8,15}$/.test(international) ? err({ kind: "unsupported_country" }) : err({ kind: "invalid" });
}

function withPlan(country: Country, national: string): Result<NormalisedPhone, PhoneNumberError> {
  const plan = NUMBERING_PLANS[country];
  if (national.length !== plan.digits || !/^\d+$/.test(national)) return err({ kind: "invalid" });
  return ok({ phone: `+${plan.callingCode}${national}` as PhoneE164, country });
}

/** What the candidate sees when the number is refused (docs/12 § Sign-in copy). */
export function describePhoneNumberError(error: PhoneNumberError): string {
  switch (error.kind) {
    case "invalid":
      return "Ce numéro n'est pas valide.";
    case "unsupported_country":
      return "Tiguidou est disponible au Cameroun et en Côte d'Ivoire pour l'instant.";
  }
}
