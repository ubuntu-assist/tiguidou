/*
 * Parsers behind the Cucumber parameter types (docs/04 § Step definitions). They turn the business wording of a
 * step into plain values. Business rules (e.g. phone normalisation) stay in the domain: these parsers only check
 * the shape of what a scenario wrote. The value shapes are test-side until the domain defines its value objects.
 */

export type Country = "CM" | "CI";
export type Currency = "XAF" | "XOF";

/** Money is an integer amount in the currency's minor unit (XAF/XOF have none) plus an ISO code (CLAUDE.md §6). */
export interface MoneyValue {
  readonly amount: number;
  readonly currency: Currency;
}

const CURRENCY_BY_COUNTRY: Record<Country, Currency> = { CM: "XAF", CI: "XOF" };

/** "2 500 FCFA" (space, no-break space or narrow no-break space as thousands separator). */
export function parseMontant(digits: string, country: Country | undefined): MoneyValue {
  if (country === undefined) {
    throw new Error(
      `An amount in FCFA ("${digits} FCFA") needs the candidate's country to know if it is XAF or XOF: ` +
        "a step must set the country first (e.g. « Aïcha est connectée au Cameroun »).",
    );
  }
  const amount = Number(digits.replace(/[\s\u00A0\u202F]/g, ""));
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error(`Invalid amount: "${digits}"`);
  }
  return { amount, currency: CURRENCY_BY_COUNTRY[country] };
}

export interface NclcValue {
  readonly level: number;
}

/** NCLC levels go from 1 to 12 (docs/02). */
export function parseNclc(level: string): NclcValue {
  return { level: toNclcLevel(level) };
}

export interface NclcRangeValue {
  readonly min: number;
  readonly max: number;
}

/** "NCLC 8–9" (en dash; a hyphen is tolerated). */
export function parsePlage(min: string, max: string): NclcRangeValue {
  const range = { min: toNclcLevel(min), max: toNclcLevel(max) };
  if (range.min > range.max) {
    throw new Error(`Invalid NCLC range: ${String(range.min)}–${String(range.max)}`);
  }
  return range;
}

function toNclcLevel(text: string): number {
  const level = Number(text);
  if (!Number.isInteger(level) || level < 1 || level > 12) {
    throw new Error(`Invalid NCLC level: "${text}" (expected 1 to 12)`);
  }
  return level;
}

export type DurationUnit = "seconds" | "minutes" | "hours" | "days" | "months";

export interface DurationValue {
  readonly value: number;
  readonly unit: DurationUnit;
}

const DURATION_UNITS: Record<string, DurationUnit> = {
  seconde: "seconds",
  minute: "minutes",
  heure: "hours",
  jour: "days",
  mois: "months",
};

/** "7 jours", "15 minutes", "1 heure", "12 mois". */
export function parseDuree(value: string, unit: string): DurationValue {
  const singular = unit === "mois" ? unit : unit.replace(/s$/, "");
  const normalised = DURATION_UNITS[singular];
  if (normalised === undefined) {
    throw new Error(`Unknown duration unit: "${unit}"`);
  }
  return { value: Number(value), unit: normalised };
}

export interface PhoneInput {
  /** Exactly what the candidate typed; normalisation to E.164 is domain behaviour. */
  readonly raw: string;
  readonly format: "e164" | "local-cm" | "local-ci";
}

/** E.164 ("+237677123456"), or local formats: CM 9 digits ("6 77 12 34 56"), CI 10 digits ("07 08 12 34 56"). */
export function parseTelephone(raw: string): PhoneInput {
  const compact = raw.replace(/[\s.\u00A0]/g, "");
  if (/^\+\d{8,15}$/.test(compact)) return { raw, format: "e164" };
  if (/^[26]\d{8}$/.test(compact)) return { raw, format: "local-cm" };
  if (/^0\d{9}$/.test(compact)) return { raw, format: "local-ci" };
  throw new Error(
    `Unrecognised phone number "${raw}": expected E.164, CM local (9 digits) or CI local (10 digits)`,
  );
}
