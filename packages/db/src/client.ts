import type { DatabaseConfig } from "@tiguidou/config";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";

import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

export interface DatabaseConnection {
  readonly db: Database;
  close(): Promise<void>;
}

/**
 * One pool per process (docs/03), sized by DB_POOL_MAX. With `tls` the connection is encrypted and the server
 * certificate verified against the system's trusted authorities; the configuration has already refused URL
 * settings that would weaken it (packages/config). Sessions run in UTC.
 */
export function openDatabase(config: Pick<DatabaseConfig, "poolMax" | "tls"> & { readonly url: string }) {
  const pool = new pg.Pool({
    connectionString: config.url,
    max: config.poolMax,
    ssl: config.tls ? { rejectUnauthorized: true } : false,
    options: "-c TimeZone=UTC",
  });
  return { db: drizzle(pool, { schema }), close: () => pool.end() } satisfies DatabaseConnection;
}

/** A database bound to one client, e.g. inside a transaction the contract tests roll back. */
export function databaseOn(client: pg.Client): Database {
  return drizzle(client, { schema });
}
