// @ts-check
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores([
    "**/node_modules/",
    "**/dist/",
    "**/.next/",
    "**/.features-gen/",
    "**/test-results/",
    "**/.lighthouse/",
    "**/.turbo/",
    "services/audio-ml/",
    "packages/contracts/src/generated/",
  ]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  { files: ["**/*.js", "**/*.mjs"], extends: [tseslint.configs.disableTypeChecked] },

  // Hexagonal boundary (ADR-0001, CLAUDE.md §7): the domain imports nothing but its own files
  // and *types* from @tiguidou/exam-specs. Tests may also import the test runner.
  {
    files: ["packages/domain/src/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@tiguidou/exam-specs",
              allowTypeImports: true,
              message: "packages/domain may import only types from @tiguidou/exam-specs.",
            },
          ],
          patterns: [
            {
              regex: "^(?!\\.{1,2}/|@tiguidou/exam-specs$)",
              message:
                "packages/domain is pure: no SDK, Node built-in or other package imports (only relative files and types from @tiguidou/exam-specs).",
            },
          ],
        },
      ],
    },
  },
  prettier,
);
