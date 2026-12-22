import { err, ok, type Result } from "../result";

export interface ContentPolicy {
  /** Immigration-advice phrases from configuration (packages/config). A list cannot catch every paraphrase:
   *  published copy also gets human review (docs/12). */
  readonly immigrationAdvicePhrases: readonly string[];
}

export type ContentCheckError = { readonly kind: "banned_claims"; readonly found: readonly string[] };

/** Whole phrases that always pass (docs/12 § Allow-list). They do not shield a banned word elsewhere in the text. */
const ALLOWED_PHRASES = [
  "Tiguidou est un service indépendant de préparation. Non affilié à IRCC, France Éducation international ni à la CCI Paris Île-de-France.",
  "Estimation non officielle",
  "aucune garantie de résultat",
  "sans garantie de résultat",
  "résultats officiels",
  "résultat officiel",
  "examen officiel",
].map(normalize);

/** Claims about Tiguidou, every word form, matched on normalised text (no accents, lower case). */
const BANNED_PATTERNS: readonly RegExp[] = [
  /\bofficiel\w*/g,
  /\bcertifi(?:e|ee|es|ees|er|ent|ons|ez)\b/g,
  /\bagre(?:e|ee|es|ees)\b/g,
  /\bgaranti\w*/g,
  /\b100 ?%/g,
  /\breussites? assurees?\b/g,
  /\bvrais? sujets?\b/g,
  /\bsujets? de l'examen\b/g,
];

/**
 * The content check for text shown to candidates (docs/12 § Banned claims): case- and accent-insensitive, any kind
 * of space, every word form. Runs on candidate-facing copy and on AI feedback before it is shown.
 */
export function checkCandidateText(text: string, policy: ContentPolicy): Result<void, ContentCheckError> {
  let remaining = normalize(text);
  for (const phrase of ALLOWED_PHRASES) remaining = remaining.split(phrase).join(" ");

  const found: { index: number; text: string }[] = [];
  for (const pattern of BANNED_PATTERNS) {
    for (const match of remaining.matchAll(pattern)) found.push({ index: match.index, text: match[0] });
  }
  for (const phrase of policy.immigrationAdvicePhrases.map(normalize)) {
    const index = remaining.indexOf(phrase);
    if (index >= 0) found.push({ index, text: phrase });
  }

  if (found.length === 0) return ok(undefined);
  return err({
    kind: "banned_claims",
    found: found.sort((a, b) => a.index - b.index).map((item) => item.text),
  });
}

/** Lower case, no accents, typographic apostrophes as ', every kind of space (incl. U+00A0, U+202F) as one space. */
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[\u2019\u02BC]/g, "'")
    .replace(/\s+/gu, " ")
    .trim();
}
