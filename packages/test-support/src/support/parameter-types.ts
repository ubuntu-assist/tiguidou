import { defineParameterType } from "@cucumber/cucumber";

import { parseDuree, parseMontant, parseNclc, parseNote, parsePlage, parseTelephone } from "../parameters";
import type { TiguidouWorld } from "../world";

// Quoted values ("NCLC 9", "NCLC 8–9", "6 77 12 34 56") match how the feature files are written.

defineParameterType({
  name: "montant",
  regexp: /(\d{1,3}(?:[ \u00A0\u202F]\d{3})+|\d+) FCFA/,
  transformer(this: TiguidouWorld, digits: string) {
    return parseMontant(digits, this.candidateCountry);
  },
});

defineParameterType({
  name: "nclc",
  regexp: /"NCLC (\d{1,2})"/,
  transformer: parseNclc,
});

defineParameterType({
  name: "plage",
  regexp: /"NCLC (\d{1,2})[–-](\d{1,2})"/,
  transformer: parsePlage,
});

defineParameterType({
  name: "durée",
  regexp: /(\d+) (secondes?|minutes?|heures?|jours?|mois)/,
  transformer: parseDuree,
});

defineParameterType({
  name: "téléphone",
  regexp: /"(\+?[\d .]{8,20})"/,
  transformer: parseTelephone,
});

defineParameterType({
  name: "note",
  regexp: /\d+(?:,\d+)?/,
  transformer: parseNote,
});
