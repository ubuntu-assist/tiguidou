import type { OtpPolicy, Result } from "@tiguidou/domain";
import { err, ok } from "@tiguidou/domain";

/** Deployment environments (docs/03). Names are exact: « Production » is not « production ». */
export const APP_ENVS = ["local", "test", "staging", "production"] as const;
export type AppEnv = (typeof APP_ENVS)[number];

export interface Config {
  readonly appEnv: AppEnv;
  readonly otp: OtpPolicy;
  readonly secrets: {
    /** HMAC key of the stored sign-in codes. */
    readonly otpPepper: string;
    /** Signs the session cookie. */
    readonly sessionSecret: string;
  };
  /** Token of the test-only endpoint; only ever honoured when APP_ENV is local or test (docs/10). */
  readonly e2eTestToken: string | null;
}

export type ConfigError =
  | { readonly kind: "app_env_missing" }
  | { readonly kind: "app_env_unknown"; readonly value: string }
  | { readonly kind: "invalid_setting"; readonly key: string; readonly value: string }
  | { readonly kind: "secret_missing"; readonly key: SecretKey }
  | { readonly kind: "secret_too_short"; readonly key: SecretKey };

type SecretKey = "OTP_PEPPER" | "SESSION_SECRET";

/** Minimum length of a secret, in bytes (docs/10). */
const MIN_SECRET_BYTES = 32;

/**
 * Used in local and test installations when a secret is not set. Public by construction: staging and production
 * refuse to start without real secrets.
 */
export const DEVELOPMENT_SECRET = "tiguidou-development-secret-not-for-real-use";

/** docs/03 § Configuration; the per-connection limit is only an anti-abuse ceiling (docs/10). */
export const DEFAULT_OTP_POLICY: OtpPolicy = {
  expiryMinutes: 5,
  maxAttempts: 5,
  lockoutMinutes: 15,
  maxPerPhonePerHour: 3,
  maxPerConnectionPerHour: 60,
};

const OTP_KEYS: Readonly<Record<keyof OtpPolicy, string>> = {
  expiryMinutes: "OTP_EXPIRY_MIN",
  maxAttempts: "OTP_MAX_ATTEMPTS",
  lockoutMinutes: "OTP_LOCKOUT_MIN",
  maxPerPhonePerHour: "OTP_MAX_PER_PHONE_PER_HOUR",
  maxPerConnectionPerHour: "OTP_MAX_PER_IP_PER_HOUR",
};

/**
 * Reads and checks the configuration once, at startup. A missing or unknown APP_ENV refuses to start: an
 * installation must never fall back to the more lenient development rules (features/configuration.feature).
 */
export function loadConfig(env: Readonly<Record<string, string | undefined>>): Result<Config, ConfigError> {
  const value = env["APP_ENV"];
  if (value === undefined || value === "") return err({ kind: "app_env_missing" });
  if (!isAppEnv(value)) return err({ kind: "app_env_unknown", value });
  const otp = { ...DEFAULT_OTP_POLICY };
  for (const [field, key] of Object.entries(OTP_KEYS) as [keyof OtpPolicy, string][]) {
    const setting = env[key];
    if (setting === undefined || setting === "") continue;
    if (!/^[1-9]\d*$/.test(setting)) return err({ kind: "invalid_setting", key, value: setting });
    otp[field] = Number(setting);
  }
  const secrets = { otpPepper: "", sessionSecret: "" };
  for (const [field, key] of [
    ["otpPepper", "OTP_PEPPER"],
    ["sessionSecret", "SESSION_SECRET"],
  ] as const) {
    const secret = env[key];
    if (secret === undefined || secret === "") {
      if (value === "staging" || value === "production") return err({ kind: "secret_missing", key });
      secrets[field] = DEVELOPMENT_SECRET;
    } else if ((value === "staging" || value === "production") && byteLength(secret) < MIN_SECRET_BYTES) {
      return err({ kind: "secret_too_short", key });
    } else {
      secrets[field] = secret;
    }
  }
  const token = env["E2E_TEST_TOKEN"];
  return ok({
    appEnv: value,
    otp,
    secrets,
    e2eTestToken: token === undefined || token === "" ? null : token,
  });
}

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function describeConfigError(error: ConfigError): string {
  switch (error.kind) {
    case "app_env_missing":
      return "environnement non défini";
    case "app_env_unknown":
      return `environnement inconnu : ${error.value}`;
    case "invalid_setting":
      return `réglage invalide : ${error.key}=${error.value}`;
    // Never the secret's value.
    case "secret_missing":
      return `secret manquant : ${error.key}`;
    case "secret_too_short":
      return `secret trop court (${String(MIN_SECRET_BYTES)} octets minimum) : ${error.key}`;
  }
}

function isAppEnv(value: string): value is AppEnv {
  return (APP_ENVS as readonly string[]).includes(value);
}
