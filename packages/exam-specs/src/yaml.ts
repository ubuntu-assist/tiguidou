import { parse } from "yaml";

/**
 * Parses one spec file (YAML 1.2 core schema: dates such as 2026-01-15 and versions such as 2026-01 stay strings).
 * The result is checked by loadExamSpecs.
 */
export function parseSpecYaml(text: string): unknown {
  return parse(text, { version: "1.2", schema: "core", uniqueKeys: true });
}
