import { defineConfig } from "vitest/config";

// The Postgres contract tests share one database: one file at a time.
export default defineConfig({ test: { fileParallelism: false } });
