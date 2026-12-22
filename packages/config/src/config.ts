import type { Result } from "@tiguidou/domain";
import { err, ok } from "@tiguidou/domain";

/** Deployment environments (docs/03). Names are exact: « Production » is not « production ». */
export const APP_ENVS = ["local", "test", "staging", "production"] as const;
export type AppEnv = (typeof APP_ENVS)[number];

export interface Config {
  readonly appEnv: AppEnv;
}

export type ConfigError =
  { readonly kind: "app_env_missing" } | { readonly kind: "app_env_unknown"; readonly value: string };

/**
 * Reads and checks the configuration once, at startup. A missing or unknown APP_ENV refuses to start: an
 * installation must never fall back to the more lenient development rules (features/configuration.feature).
 */
export function loadConfig(env: Readonly<Record<string, string | undefined>>): Result<Config, ConfigError> {
  const value = env["APP_ENV"];
  if (value === undefined || value === "") return err({ kind: "app_env_missing" });
  if (!isAppEnv(value)) return err({ kind: "app_env_unknown", value });
  return ok({ appEnv: value });
}

export function describeConfigError(error: ConfigError): string {
  switch (error.kind) {
    case "app_env_missing":
      return "environnement non défini";
    case "app_env_unknown":
      return `environnement inconnu : ${error.value}`;
  }
}

function isAppEnv(value: string): value is AppEnv {
  return (APP_ENVS as readonly string[]).includes(value);
}
