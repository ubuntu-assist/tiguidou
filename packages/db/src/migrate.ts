/* `pnpm db:migrate`: applies the pending migrations to DATABASE_URL (TLS in staging and production). */
import { describeConfigError, loadDatabaseConfig } from "@tiguidou/config";

import { openDatabase } from "./client";
import { applyMigrations } from "./migrations";

const config = loadDatabaseConfig(process.env);
if (!config.ok) {
  console.error(`Configuration invalide : ${describeConfigError(config.error)}`);
  process.exit(1);
}
const { url } = config.value;
if (url === null) {
  console.error("Configuration invalide : DATABASE_URL manquant");
  process.exit(1);
}
const connection = openDatabase({ ...config.value, url });
try {
  await applyMigrations(connection.db);
  console.log("Migrations appliquées.");
} finally {
  await connection.close();
}
