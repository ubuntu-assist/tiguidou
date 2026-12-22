import { describe, expect, it } from "vitest";

import { checkCandidateText } from "./check";

const policy = { immigrationAdvicePhrases: ["tu auras ta résidence permanente", "ton visa est assuré"] };
const check = (text: string) => checkCandidateText(text, policy);

describe("checkCandidateText", () => {
  it.each([
    "résultat garanti",
    "RÉSULTAT GARANTI",
    "resultat garanti",
    "aucune garantie de remboursement",
    "nous garantissons ton score",
    "100 % de réussite",
    "100% de réussite",
    "100\u00A0% de réussite",
    "100\u202F% en ligne",
    "partenaire officiel",
    "Tiguidou, la préparation officielle",
    "reconnu officiellement",
    "ton score officiel",
    "méthode certifiée",
    "centre agréé",
    "réussite assurée",
    "vrais sujets de l'examen",
    "les sujets de l\u2019examen",
    "le sujet de l'examen",
    "Estimation non officielle, résultat garanti",
    "Tu auras ta résidence permanente !",
    "TON VISA EST ASSURE",
  ])("rejects « %s »", (text) => {
    expect(check(text).ok).toBe(false);
  });

  it.each([
    "Estimation non officielle",
    "ESTIMATION NON OFFICIELLE",
    "Tiguidou est un service indépendant de préparation. Non affilié à IRCC, France Éducation international ni à la CCI Paris Île-de-France.",
    "Compare avec ton résultat officiel",
    "Tes résultats officiels arrivent par courriel.",
    "le jour de l'examen officiel",
    "aucune garantie de résultat",
    "Sans garantie de résultat, mais avec méthode.",
    "Un entraînement agréable",
    "Ton niveau estimé : NCLC 8–9 en expression orale.",
  ])("accepts « %s »", (text) => {
    expect(check(text)).toEqual({ ok: true, value: undefined });
  });

  it("names what it found", () => {
    expect(check("Résultat garanti, 100 % de réussite, méthode certifiée")).toEqual({
      ok: false,
      error: { kind: "banned_claims", found: ["garanti", "100 %", "certifiee"] },
    });
  });
});
