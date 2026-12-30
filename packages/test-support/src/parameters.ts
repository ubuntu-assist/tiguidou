/*
 * Parsers behind the Cucumber parameter types (docs/04 § Step definitions). They turn the business wording of a
 * step into plain values. Business rules (e.g. phone normalisation) stay in the domain: these parsers only check
 * the shape of what a scenario wrote, and return domain value types.
 */
import type {
  Confidence,
  Country,
  Currency,
  Money,
  NclcConversion,
  NclcLevel,
  NclcRange,
  Skill,
  TargetExam,
} from "@tiguidou/domain";
import { SKILLS, TARGET_EXAMS } from "@tiguidou/exam-specs";

export type { Country, Currency };

/** Money is an integer amount in the currency's minor unit (XAF/XOF have none) plus an ISO code (CLAUDE.md §6). */
export type MoneyValue = Money;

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
  readonly level: NclcLevel;
}

/** NCLC levels go from 1 to 12 (docs/02). */
export function parseNclc(level: string): NclcValue {
  return { level: toNclcLevel(level) };
}

export type NclcRangeValue = NclcRange;

/** "NCLC 8–9" (en dash; a hyphen is tolerated). */
export function parsePlage(min: string, max: string): NclcRangeValue {
  const range = { min: toNclcLevel(min), max: toNclcLevel(max) };
  if (range.min > range.max) {
    throw new Error(`Invalid NCLC range: ${String(range.min)}–${String(range.max)}`);
  }
  return range;
}

function toNclcLevel(text: string): NclcLevel {
  const level = Number(text);
  if (!Number.isInteger(level) || level < 1 || level > 12) {
    throw new Error(`Invalid NCLC level: "${text}" (expected 1 to 12)`);
  }
  return level as NclcLevel;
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

const MS_PER_DURATION_UNIT: Readonly<Record<Exclude<DurationUnit, "months">, number>> = {
  seconds: 1000,
  minutes: 60_000,
  hours: 3_600_000,
  days: 86_400_000,
};

/** A delay in milliseconds: "6 minutes", "4 minutes et 59 secondes" (no months: their length varies). */
export function parseDelai(text: string): number {
  const parts = text.split(" et ");
  return parts.reduce((total, part) => {
    const match = /^(\d+) (\S+)$/.exec(part.trim());
    if (!match) throw new Error(`Unrecognised delay: "${text}"`);
    const { value, unit } = parseDuree(match[1] ?? "", match[2] ?? "");
    if (unit === "months") throw new Error(`A delay cannot be in months: "${text}"`);
    return total + value * MS_PER_DURATION_UNIT[unit];
  }, 0);
}

const COUNTRY_PHRASES: Readonly<Record<string, Country>> = { "au Cameroun": "CM", "en Côte d'Ivoire": "CI" };

/** « au Cameroun », « en Côte d'Ivoire » as steps write the launch countries. */
export function parseCountryPhrase(phrase: string): Country {
  const country = COUNTRY_PHRASES[phrase];
  if (country === undefined) throw new Error(`Unknown country phrase: « ${phrase} »`);
  return country;
}

/** UTC offset of each launch country's time zone (Africa/Douala UTC+1, Africa/Abidjan UTC+0, no daylight saving). */
const UTC_OFFSETS: Readonly<Record<Country, string>> = { CM: "+01:00", CI: "+00:00" };

/**
 * The instant a scenario means by « à 9 h 20 » on a given day: times in steps are the candidate's local time
 * (docs/12: times are shown in the candidate's country zone).
 */
export function localInstant(day: string, time: string, country: Country): string {
  const match = /^(\d{1,2}) h (\d{2})$/.exec(time.trim());
  if (!match) throw new Error(`Unrecognised time: "${time}" (expected « 9 h 20 »)`);
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) throw new Error(`Invalid time: "${time}"`);
  return `${day}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00${UTC_OFFSETS[country]}`;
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

const APP_ENV_BY_FRENCH_NAME: Readonly<Record<string, string>> = {
  développement: "local",
  préproduction: "staging",
  production: "production",
};

/**
 * The APP_ENV value a scenario means by « l'environnement "<nom>" » (docs/04): the three French names map to
 * local, staging and production; any other text is passed through unchanged, so a scenario can state a wrong value.
 */
export function appEnvSetting(frenchName: string): string {
  return APP_ENV_BY_FRENCH_NAME[frenchName] ?? frenchName;
}

/** "TCF_CANADA" or "TEF_CANADA", as scenarios name the exams. */
export function parseExam(name: string): TargetExam {
  const exam = TARGET_EXAMS.find((candidate) => candidate === name);
  if (exam === undefined) throw new Error(`Unknown exam: "${name}" (expected ${TARGET_EXAMS.join(" or ")})`);
  return exam;
}

/** "CO", "CE", "EO" or "EE". */
export function parseSkill(name: string): Skill {
  const skill = SKILLS.find((candidate) => candidate === name);
  if (skill === undefined) throw new Error(`Unknown skill: "${name}" (expected ${SKILLS.join(", ")})`);
  return skill;
}

/** A raw score with a French decimal comma: "14", "13,5". */
export function parseNote(text: string): number {
  if (!/^\d+(?:,\d+)?$/.test(text))
    throw new Error(`Invalid raw score: "${text}" (expected e.g. 14 or 13,5)`);
  return Number(text.replace(",", "."));
}

/** "NCLC 9" or "sous NCLC 7" (a score under the table's lowest level), as a conversion result. */
export function parseNiveau(text: string): NclcConversion {
  const below = /^sous NCLC (\d{1,2})$/.exec(text);
  if (below?.[1] !== undefined) return { kind: "below", lowest: toNclcLevel(below[1]) };
  const level = /^NCLC (\d{1,2})$/.exec(text);
  if (level?.[1] !== undefined) return { kind: "level", nclc: toNclcLevel(level[1]) };
  throw new Error(`Invalid level: "${text}" (expected "NCLC n" or "sous NCLC n")`);
}

const CONFIDENCE_BY_LABEL: Readonly<Record<string, Confidence>> = {
  indicative: "indicative",
  faible: "low",
  moyenne: "medium",
  élevée: "high",
};

/** The confidence labels of the report (docs/12): "indicative", "faible", "moyenne", "élevée". */
export function parseConfiance(label: string): Confidence {
  const confidence = CONFIDENCE_BY_LABEL[label];
  if (confidence === undefined) throw new Error(`Unknown confidence label: "${label}"`);
  return confidence;
}

/**
 * Secrets of a correctly configured installation: scenarios about APP_ENV start the system with these, so staging
 * and production do not refuse to start for a reason the scenario is not about (docs/10).
 */
export const VALID_SECRETS: Readonly<Record<string, string>> = {
  OTP_PEPPER: "scenario-pepper-0123456789abcdefghij",
  SESSION_SECRET: "scenario-session-0123456789abcdefghij",
  DATABASE_URL: "postgres://scenario:scenario@db.invalid:5432/tiguidou",
};
