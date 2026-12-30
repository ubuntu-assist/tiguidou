// Migrations live at @tiguidou/db/migrations, apart: servers never apply them (pnpm db:migrate does).
export { databaseOn, openDatabase } from "./client";
export type { Database, DatabaseConnection } from "./client";
export {
  DrizzleCandidateRepository,
  DrizzleConsentRepository,
  DrizzleOtpChallengeRepository,
  DrizzleOtpRequestLog,
  DrizzleSessionRepository,
  drizzleRepositories,
} from "./repositories";
