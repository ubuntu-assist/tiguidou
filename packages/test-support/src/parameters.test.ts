import { describe, expect, it } from "vitest";

import {
  appEnvSetting,
  localInstant,
  parseConfiance,
  parseCountryPhrase,
  parseDelai,
  parseDuree,
  parseExam,
  parseMontant,
  parseNclc,
  parseNiveau,
  parseNote,
  parsePlage,
  parseSkill,
  parseTelephone,
} from "./parameters";

describe("{montant}", () => {
  it.each([
    ["CM", "XAF"],
    ["CI", "XOF"],
  ] as const)("2 500 FCFA in %s is 2500 %s", (country, currency) => {
    expect(parseMontant("2 500", country)).toEqual({ amount: 2500, currency });
  });

  it("accepts no-break spaces as thousands separators", () => {
    expect(parseMontant("2\u202F500", "CM")).toEqual({ amount: 2500, currency: "XAF" });
    expect(parseMontant("12\u00A0000", "CI")).toEqual({ amount: 12000, currency: "XOF" });
  });

  it("needs the candidate's country", () => {
    expect(() => parseMontant("2 500", undefined)).toThrow(/needs the candidate's country/);
  });
});

describe("{nclc} and {plage}", () => {
  it("parses a level", () => {
    expect(parseNclc("9")).toEqual({ level: 9 });
  });

  it("parses a range", () => {
    expect(parsePlage("8", "9")).toEqual({ min: 8, max: 9 });
  });

  it.each(["0", "13"])("rejects level %s", (level) => {
    expect(() => parseNclc(level)).toThrow(/Invalid NCLC level/);
  });

  it("rejects an inverted range", () => {
    expect(() => parsePlage("9", "8")).toThrow(/Invalid NCLC range/);
  });
});

describe("{durée}", () => {
  it.each([
    ["7", "jours", { value: 7, unit: "days" }],
    ["1", "heure", { value: 1, unit: "hours" }],
    ["15", "minutes", { value: 15, unit: "minutes" }],
    ["30", "secondes", { value: 30, unit: "seconds" }],
    ["12", "mois", { value: 12, unit: "months" }],
  ])("%s %s", (value, unit, expected) => {
    expect(parseDuree(value, unit)).toEqual(expected);
  });

  it("rejects an unknown unit", () => {
    expect(() => parseDuree("2", "semaines")).toThrow(/Unknown duration unit/);
  });
});

describe("{téléphone}", () => {
  it.each([
    ["6 77 12 34 56", "local-cm"],
    ["07 08 12 34 56", "local-ci"],
    ["+237677123456", "e164"],
    ["+225 07 08 12 34 56", "e164"],
  ])("%s is %s, kept as typed", (raw, format) => {
    expect(parseTelephone(raw)).toEqual({ raw, format });
  });

  it("rejects other shapes", () => {
    expect(() => parseTelephone("12 34")).toThrow(/Unrecognised phone number/);
  });
});

describe("appEnvSetting", () => {
  it("maps the French environment names to APP_ENV", () => {
    expect(appEnvSetting("développement")).toBe("local");
    expect(appEnvSetting("préproduction")).toBe("staging");
    expect(appEnvSetting("production")).toBe("production");
  });

  it("passes any other value through unchanged", () => {
    expect(appEnvSetting("")).toBe("");
    expect(appEnvSetting("Production")).toBe("Production");
    expect(appEnvSetting("recette")).toBe("recette");
  });
});

describe("parseExam", () => {
  it("accepts the two exams and refuses anything else", () => {
    expect(parseExam("TCF_CANADA")).toBe("TCF_CANADA");
    expect(parseExam("TEF_CANADA")).toBe("TEF_CANADA");
    expect(() => parseExam("tcf")).toThrow(/Unknown exam/);
  });
});

describe("parseSkill", () => {
  it("accepts the four skills and refuses anything else", () => {
    expect(["CO", "CE", "EO", "EE"].map(parseSkill)).toEqual(["CO", "CE", "EO", "EE"]);
    expect(() => parseSkill("eo")).toThrow(/Unknown skill/);
  });
});

describe("parseNote", () => {
  it("reads integers and French decimals", () => {
    expect(parseNote("14")).toBe(14);
    expect(parseNote("13,5")).toBe(13.5);
  });

  it("refuses a dot or anything else", () => {
    expect(() => parseNote("13.5")).toThrow(/Invalid raw score/);
    expect(() => parseNote("-1")).toThrow(/Invalid raw score/);
  });
});

describe("parseNiveau", () => {
  it("reads a level and a « sous NCLC » result", () => {
    expect(parseNiveau("NCLC 10")).toEqual({ kind: "level", nclc: 10 });
    expect(parseNiveau("sous NCLC 7")).toEqual({ kind: "below", lowest: 7 });
  });

  it("refuses anything else", () => {
    expect(() => parseNiveau("NCLC 13")).toThrow(/Invalid NCLC level/);
    expect(() => parseNiveau("B2")).toThrow(/Invalid level/);
  });
});

describe("parseConfiance", () => {
  it("reads the four confidence labels", () => {
    expect(["indicative", "faible", "moyenne", "élevée"].map(parseConfiance)).toEqual([
      "indicative",
      "low",
      "medium",
      "high",
    ]);
    expect(() => parseConfiance("forte")).toThrow(/Unknown confidence label/);
  });
});

describe("parseDelai", () => {
  it.each([
    ["6 minutes", 360_000],
    ["1 minute", 60_000],
    ["4 minutes et 59 secondes", 299_000],
    ["1 heure et 1 seconde", 3_601_000],
  ] as const)("%s is %d ms", (text, ms) => {
    expect(parseDelai(text)).toBe(ms);
  });

  it.each(["six minutes", "2 mois", "4 minutes, 59 secondes"])("refuses %j", (text) => {
    expect(() => parseDelai(text)).toThrow();
  });
});

describe("localInstant", () => {
  it("reads « 9 h 20 » in the candidate's country zone", () => {
    expect(localInstant("2027-03-01", "9 h 20", "CM")).toBe("2027-03-01T09:20:00+01:00");
    expect(localInstant("2027-03-01", "10 h 00", "CI")).toBe("2027-03-01T10:00:00+00:00");
  });

  it.each(["9h20", "9 h 2", "24 h 00", "9 h 60"])("refuses %j", (time) => {
    expect(() => localInstant("2027-03-01", time, "CM")).toThrow();
  });
});

describe("parseCountryPhrase", () => {
  it("reads the launch countries", () => {
    expect(parseCountryPhrase("au Cameroun")).toBe("CM");
    expect(parseCountryPhrase("en Côte d'Ivoire")).toBe("CI");
    expect(() => parseCountryPhrase("au Sénégal")).toThrow();
  });
});
