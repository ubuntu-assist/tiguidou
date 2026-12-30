import { describe, expect, it } from "vitest";

import {
  DEFAULT_OTP_POLICY,
  DEVELOPMENT_SECRET,
  describeConfigError,
  loadConfig,
  loadDatabaseConfig,
} from "./config";

const devSecrets = { otpPepper: DEVELOPMENT_SECRET, sessionSecret: DEVELOPMENT_SECRET };
const STRONG = "x".repeat(32);
const DB = "postgres://app:pw@db.example.org:5432/tiguidou";

describe("loadConfig", () => {
  it.each(["local", "test", "staging", "production"] as const)("accepts APP_ENV=%s", (appEnv) => {
    const secrets =
      appEnv === "local" || appEnv === "test"
        ? {}
        : { OTP_PEPPER: STRONG, SESSION_SECRET: STRONG, DATABASE_URL: DB };
    const result = loadConfig({ APP_ENV: appEnv, ...secrets });
    expect(result.ok && result.value.appEnv).toBe(appEnv);
    expect(result.ok && result.value.otp).toEqual(DEFAULT_OTP_POLICY);
  });

  it.each([{}, { APP_ENV: "" }])("refuses a missing or empty APP_ENV (%o)", (env) => {
    expect(loadConfig(env)).toEqual({ ok: false, error: { kind: "app_env_missing" } });
  });

  it.each(["recette", "Production", " production", "dev"])("refuses an unknown APP_ENV %j", (value) => {
    expect(loadConfig({ APP_ENV: value })).toEqual({ ok: false, error: { kind: "app_env_unknown", value } });
  });
});

describe("OTP thresholds (docs/03 § Configuration)", () => {
  it("defaults to 5 min expiry, 5 attempts, 15 min lockout, 3 per phone and 60 per connection per hour", () => {
    expect(DEFAULT_OTP_POLICY).toEqual({
      expiryMinutes: 5,
      maxAttempts: 5,
      lockoutMinutes: 15,
      maxPerPhonePerHour: 3,
      maxPerConnectionPerHour: 60,
    });
  });

  it("reads each threshold from the environment", () => {
    const result = loadConfig({
      APP_ENV: "test",
      OTP_EXPIRY_MIN: "10",
      OTP_MAX_ATTEMPTS: "3",
      OTP_LOCKOUT_MIN: "30",
      OTP_MAX_PER_PHONE_PER_HOUR: "4",
      OTP_MAX_PER_IP_PER_HOUR: "100",
    });
    expect(result.ok && result.value.otp).toEqual({
      expiryMinutes: 10,
      maxAttempts: 3,
      lockoutMinutes: 30,
      maxPerPhonePerHour: 4,
      maxPerConnectionPerHour: 100,
    });
  });

  it("treats an empty value as unset", () => {
    expect(loadConfig({ APP_ENV: "test", OTP_EXPIRY_MIN: "" })).toEqual({
      ok: true,
      value: {
        appEnv: "test",
        otp: DEFAULT_OTP_POLICY,
        secrets: devSecrets,
        e2eTestToken: null,
        database: { url: null, poolMax: 10, tls: false },
      },
    });
  });

  it.each(["0", "-1", "5.5", "cinq", " 5", "05"])(
    "refuses OTP_EXPIRY_MIN=%j: not a positive integer",
    (value) => {
      expect(loadConfig({ APP_ENV: "test", OTP_EXPIRY_MIN: value })).toEqual({
        ok: false,
        error: { kind: "invalid_setting", key: "OTP_EXPIRY_MIN", value },
      });
    },
  );
});

describe("secrets (docs/10)", () => {
  it.each(["staging", "production"] as const)(
    "%s refuses to start without OTP_PEPPER or SESSION_SECRET",
    (appEnv) => {
      expect(loadConfig({ APP_ENV: appEnv, SESSION_SECRET: STRONG })).toEqual({
        ok: false,
        error: { kind: "secret_missing", key: "OTP_PEPPER" },
      });
      expect(loadConfig({ APP_ENV: appEnv, OTP_PEPPER: STRONG, SESSION_SECRET: "" })).toEqual({
        ok: false,
        error: { kind: "secret_missing", key: "SESSION_SECRET" },
      });
    },
  );

  it.each(["staging", "production"] as const)("%s refuses a secret shorter than 32 bytes", (appEnv) => {
    expect(loadConfig({ APP_ENV: appEnv, OTP_PEPPER: "x".repeat(31), SESSION_SECRET: STRONG })).toEqual({
      ok: false,
      error: { kind: "secret_too_short", key: "OTP_PEPPER" },
    });
  });

  it("counts bytes, not characters", () => {
    // 16 « é » are 16 characters but 32 bytes in UTF-8.
    const result = loadConfig({
      APP_ENV: "production",
      OTP_PEPPER: "é".repeat(16),
      SESSION_SECRET: STRONG,
      DATABASE_URL: DB,
    });
    expect(result.ok && result.value.secrets.otpPepper).toBe("é".repeat(16));
  });

  it("local and test run without secrets, on a fixed development value", () => {
    const result = loadConfig({ APP_ENV: "local" });
    expect(result.ok && result.value.secrets).toEqual(devSecrets);
  });

  it("reads the e2e test token, empty meaning none", () => {
    const withToken = loadConfig({ APP_ENV: "test", E2E_TEST_TOKEN: "t0k3n" });
    expect(withToken.ok && withToken.value.e2eTestToken).toBe("t0k3n");
    const empty = loadConfig({ APP_ENV: "test", E2E_TEST_TOKEN: "" });
    expect(empty.ok && empty.value.e2eTestToken).toBeNull();
  });
});

describe("database (docs/03)", () => {
  const deployed = { OTP_PEPPER: STRONG, SESSION_SECRET: STRONG };

  it.each(["staging", "production"] as const)("%s refuses to start without DATABASE_URL", (appEnv) => {
    expect(loadConfig({ APP_ENV: appEnv, ...deployed })).toEqual({
      ok: false,
      error: { kind: "secret_missing", key: "DATABASE_URL" },
    });
  });

  it.each(["staging", "production"] as const)("%s requires TLS on the connection", (appEnv) => {
    const result = loadDatabaseConfig({ APP_ENV: appEnv, DATABASE_URL: DB });
    expect(result).toEqual({ ok: true, value: { url: DB, poolMax: 10, tls: true } });
  });

  it.each(["disable", "allow", "prefer", "no-verify"])("refuses sslmode=%s in production", (mode) => {
    expect(loadDatabaseConfig({ APP_ENV: "production", DATABASE_URL: `${DB}?sslmode=${mode}` })).toEqual({
      ok: false,
      error: { kind: "database_tls_required", setting: `sslmode=${mode}` },
    });
  });

  it("refuses ssl=false in staging but accepts sslmode=verify-full", () => {
    expect(loadDatabaseConfig({ APP_ENV: "staging", DATABASE_URL: `${DB}?ssl=false` })).toEqual({
      ok: false,
      error: { kind: "database_tls_required", setting: "ssl=false" },
    });
    const verified = loadDatabaseConfig({ APP_ENV: "staging", DATABASE_URL: `${DB}?sslmode=verify-full` });
    expect(verified.ok && verified.value.tls).toBe(true);
  });

  it("refuses a URL that is not a Postgres one, without repeating it", () => {
    for (const url of ["not a url", "mysql://app:pw@db/x"]) {
      expect(loadDatabaseConfig({ APP_ENV: "production", DATABASE_URL: url })).toEqual({
        ok: false,
        error: { kind: "database_url_invalid" },
      });
    }
  });

  it("local and test need no database and connect without TLS when one is given", () => {
    expect(loadDatabaseConfig({ APP_ENV: "local" })).toEqual({
      ok: true,
      value: { url: null, poolMax: 10, tls: false },
    });
    const local = loadDatabaseConfig({ APP_ENV: "test", DATABASE_URL: `${DB}?sslmode=disable` });
    expect(local.ok && local.value.tls).toBe(false);
  });

  it("reads the pool size from DB_POOL_MAX, a positive integer", () => {
    const sized = loadDatabaseConfig({ APP_ENV: "local", DB_POOL_MAX: "25" });
    expect(sized.ok && sized.value.poolMax).toBe(25);
    for (const value of ["0", "-3", "ten"]) {
      expect(loadDatabaseConfig({ APP_ENV: "local", DB_POOL_MAX: value })).toEqual({
        ok: false,
        error: { kind: "invalid_setting", key: "DB_POOL_MAX", value },
      });
    }
  });
});

describe("describeConfigError", () => {
  it("explains the failure in French", () => {
    expect(describeConfigError({ kind: "app_env_missing" })).toBe("environnement non défini");
    expect(describeConfigError({ kind: "secret_missing", key: "OTP_PEPPER" })).toBe(
      "secret manquant : OTP_PEPPER",
    );
    expect(describeConfigError({ kind: "secret_too_short", key: "SESSION_SECRET" })).toBe(
      "secret trop court (32 octets minimum) : SESSION_SECRET",
    );
    expect(describeConfigError({ kind: "invalid_setting", key: "OTP_EXPIRY_MIN", value: "0" })).toBe(
      "réglage invalide : OTP_EXPIRY_MIN=0",
    );
    expect(describeConfigError({ kind: "database_tls_required", setting: "sslmode=disable" })).toBe(
      "connexion chiffrée (TLS) obligatoire : DATABASE_URL (sslmode=disable)",
    );
    expect(describeConfigError({ kind: "database_url_invalid" })).toBe(
      "adresse de base de données invalide : DATABASE_URL",
    );
    expect(describeConfigError({ kind: "app_env_unknown", value: "recette" })).toBe(
      "environnement inconnu : recette",
    );
  });
});
