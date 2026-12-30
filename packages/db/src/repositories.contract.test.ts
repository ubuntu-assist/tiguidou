/*
 * The shared repository contracts on Postgres. Each test runs inside a transaction that is rolled back. Locally the
 * suite is skipped (with a notice) when DATABASE_URL is not set; in CI it is required.
 */
import { loadDatabaseConfig } from "@tiguidou/config";
import { describeRepositoryContracts } from "@tiguidou/test-support/contracts";
import pg from "pg";
import { beforeAll, describe, it } from "vitest";

import { databaseOn, openDatabase } from "./client";
import { applyMigrations } from "./migrations";
import { drizzleRepositories } from "./repositories";

const url = process.env["DATABASE_URL"];

if (url === undefined || url === "") {
  if (process.env["CI"])
    throw new Error("DATABASE_URL is required in CI: the Postgres contract tests must run.");
  console.warn(
    "DATABASE_URL not set: Postgres repository contracts skipped (docker compose up -d postgres).",
  );
  describe.skip("repository contracts: Postgres (DATABASE_URL not set)", () => {
    it("needs a database", () => undefined);
  });
} else {
  beforeAll(async () => {
    const config = loadDatabaseConfig({ APP_ENV: "test", DATABASE_URL: url });
    if (!config.ok) throw new Error("invalid DATABASE_URL");
    const connection = openDatabase({ ...config.value, url, poolMax: 1 });
    try {
      await applyMigrations(connection.db);
    } finally {
      await connection.close();
    }
  });

  describeRepositoryContracts("Drizzle on Postgres", {
    open: async () => {
      const client = new pg.Client({ connectionString: url, options: "-c TimeZone=UTC" });
      await client.connect();
      await client.query("begin");
      return {
        repositories: drizzleRepositories(databaseOn(client)),
        close: async () => {
          await client.query("rollback");
          await client.end();
        },
      };
    },
  });
}
