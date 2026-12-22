import { z } from "zod";

import { checkNclcTable, describeTableDefect, type TableDefect } from "./table";

import {
  type ExamSpec,
  type NclcLevel,
  SKILLS,
  type Skill,
  type SkillScale,
  TARGET_EXAMS,
  type TargetExam,
} from "./types";

/** The APP_ENV values (packages/config): this package does not depend on it, the caller passes the checked value. */
export type LoaderEnvironment = "local" | "test" | "staging" | "production";

export interface LoadOptions {
  readonly appEnv: LoaderEnvironment;
  readonly warn: (message: string) => void;
}

export interface SpecRef {
  readonly exam: TargetExam;
  readonly version: string;
}

export type LoadError =
  | { readonly kind: "invalid_document"; readonly index: number; readonly issues: string }
  | {
      readonly kind: "invalid_table";
      readonly spec: SpecRef;
      readonly skill: Skill;
      readonly defect: TableDefect;
    }
  | {
      readonly kind: "same_effective_date";
      readonly exam: TargetExam;
      readonly versions: readonly string[];
      readonly effectiveFrom: string;
    }
  | { readonly kind: "unverified"; readonly specs: readonly SpecRef[] };

export type LoadResult<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: LoadError };

/**
 * The loaded specs. It has the shape of the domain's ExamSpecProvider port (this package cannot import the domain;
 * the composition root and the steps assign it to the port type, so the compiler checks the match).
 */
export class ExamSpecCatalog {
  readonly #specs: readonly ExamSpec[];

  constructor(specs: readonly ExamSpec[]) {
    this.#specs = specs;
  }

  all(): readonly ExamSpec[] {
    return this.#specs;
  }

  list(exam: TargetExam): Promise<readonly ExamSpec[]> {
    return Promise.resolve(this.#specs.filter((spec) => spec.exam === exam));
  }

  get(
    exam: TargetExam,
    version: string,
  ): Promise<
    | { readonly ok: true; readonly value: ExamSpec }
    | {
        readonly ok: false;
        readonly error: { readonly kind: "not_found"; readonly exam: TargetExam; readonly version: string };
      }
  > {
    const spec = this.#specs.find((candidate) => candidate.exam === exam && candidate.version === version);
    return Promise.resolve(
      spec === undefined
        ? { ok: false, error: { kind: "not_found", exam, version } }
        : { ok: true, value: spec },
    );
  }
}

const isoDate = z.iso.date();
const nclcLevel = z
  .number()
  .int()
  .min(1)
  .max(12)
  .transform((level) => level as NclcLevel);
const score = z.number().int().nonnegative();

const rowSchema = z
  .strictObject({ nclc: nclcLevel, min: score, max: score })
  .refine((row) => row.min <= row.max, { error: "min must not be above max" });

const skillScaleSchema = z.strictObject({
  score_max: z.number().int().positive(),
  nclc: z.array(rowSchema).min(1),
});

const taskSchema = z.strictObject({
  code: z.string().min(1),
  skill: z.enum(SKILLS),
  preparation_seconds: z.number().int().nonnegative(),
  duration_seconds: z.number().int().positive(),
});

const documentSchema = z.strictObject({
  exam: z.enum(TARGET_EXAMS),
  version: z.string().min(1),
  effective_from: isoDate,
  source: z.string().min(1),
  verified_on: isoDate.nullable(),
  skills: z.partialRecord(z.enum(SKILLS), skillScaleSchema),
  tasks: z.array(taskSchema).default([]),
});

type SpecDocument = z.infer<typeof documentSchema>;

/**
 * Checks parsed spec documents (YAML, see ./yaml), then every NCLC table in every environment (./table), then that
 * no two versions of an exam take effect the same day, then applies the environment rule: staging and production refuse
 * any spec without a verification date; local and test load it with a warning (docs/02).
 */
export function loadExamSpecs(
  documents: readonly unknown[],
  options: LoadOptions,
): LoadResult<ExamSpecCatalog> {
  const specs: ExamSpec[] = [];
  for (const [index, document] of documents.entries()) {
    const parsed = documentSchema.safeParse(document);
    if (!parsed.success) {
      return { ok: false, error: { kind: "invalid_document", index, issues: z.prettifyError(parsed.error) } };
    }
    specs.push(toExamSpec(parsed.data));
  }

  for (const spec of specs) {
    for (const skill of SKILLS) {
      const scale = spec.skills[skill];
      const defect = scale === undefined ? null : checkNclcTable(scale);
      if (defect !== null) {
        return {
          ok: false,
          error: { kind: "invalid_table", spec: { exam: spec.exam, version: spec.version }, skill, defect },
        };
      }
    }
  }

  const sameDay = findSameEffectiveDate(specs);
  if (sameDay !== null) return { ok: false, error: sameDay };

  const unverified = specs.filter((spec) => spec.verifiedOn === null);
  if (unverified.length > 0 && (options.appEnv === "staging" || options.appEnv === "production")) {
    return {
      ok: false,
      error: { kind: "unverified", specs: unverified.map(({ exam, version }) => ({ exam, version })) },
    };
  }
  for (const spec of unverified) {
    options.warn(
      `spécification non vérifiée : ${spec.exam} ${spec.version} (acceptée en environnement ${options.appEnv})`,
    );
  }
  return { ok: true, value: new ExamSpecCatalog(specs) };
}

/** The reason in French, as the operator reads it when loading fails. */
export function describeLoadError(error: LoadError): string {
  switch (error.kind) {
    case "invalid_document":
      return `spécification illisible n° ${String(error.index + 1)} : ${error.issues}`;
    case "invalid_table":
      return `table NCLC invalide : ${error.spec.exam} ${error.spec.version} ${error.skill}, ${describeTableDefect(error.defect)}`;
    case "same_effective_date":
      return `deux versions en vigueur le même jour : ${error.exam} ${joinFrench(error.versions)} depuis le ${error.effectiveFrom}`;
    case "unverified":
      return error.specs
        .map((spec) => `spécification non vérifiée : ${spec.exam} ${spec.version}`)
        .join("\n");
  }
}

/** Two versions of an exam in effect from the same date would make the version in effect ambiguous (docs/02). */
function findSameEffectiveDate(specs: readonly ExamSpec[]): LoadError | null {
  for (const spec of specs) {
    const versions = specs
      .filter((other) => other.exam === spec.exam && other.effectiveFrom === spec.effectiveFrom)
      .map((other) => other.version);
    if (versions.length > 1) {
      return { kind: "same_effective_date", exam: spec.exam, versions, effectiveFrom: spec.effectiveFrom };
    }
  }
  return null;
}

function joinFrench(items: readonly string[]): string {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} et ${items.at(-1) ?? ""}`;
}

function toExamSpec(document: SpecDocument): ExamSpec {
  const skills: Partial<Record<Skill, SkillScale>> = {};
  for (const skill of SKILLS) {
    const scale = document.skills[skill];
    if (scale === undefined) continue;
    skills[skill] = {
      scoreMax: scale.score_max,
      nclcTable: scale.nclc.map((row) => ({ nclc: row.nclc, minScore: row.min, maxScore: row.max })),
    };
  }
  return {
    exam: document.exam,
    version: document.version,
    effectiveFrom: document.effective_from,
    source: document.source,
    verifiedOn: document.verified_on,
    tasks: document.tasks.map((task) => ({
      code: task.code,
      skill: task.skill,
      preparationSeconds: task.preparation_seconds,
      durationSeconds: task.duration_seconds,
    })),
    skills,
  };
}
