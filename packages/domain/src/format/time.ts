import type { Country } from "../model/country";

/** Display time zone of each launch country (CLAUDE.md §6, docs/12). */
export const TIME_ZONES: Readonly<Record<Country, string>> = { CM: "Africa/Douala", CI: "Africa/Abidjan" };

/** « 9 h 05 », « 10 h 00 »: the time of an instant in the candidate's country (docs/12 § French typography). */
export function formatTime(instant: Date, country: Country): string {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: TIME_ZONES[country],
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const part = (type: "hour" | "minute") => parts.find((p) => p.type === type)?.value ?? "";
  return `${String(Number(part("hour")))} h ${part("minute")}`;
}
