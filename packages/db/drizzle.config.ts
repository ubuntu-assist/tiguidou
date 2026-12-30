import { defineConfig } from "drizzle-kit";

// `generate` needs no database; `DATABASE_URL` is read only by commands that connect.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./migrations",
  dbCredentials: { url: process.env["DATABASE_URL"] ?? "" },
  strict: true,
});
