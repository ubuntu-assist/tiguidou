import { describe, expect, it } from "vitest";

import { DEFAULT_OTP_POLICY, describeConfigError, loadConfig } from "./config";

describe("loadConfig", () => {
  it.each(["local", "test", "staging", "production"] as const)("accepts APP_ENV=%s", (appEnv) => {
    expect(loadConfig({ APP_ENV: appEnv })).toEqual({ ok: true, value: { appEnv, otp: DEFAULT_OTP_POLICY } });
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
    expect(result).toEqual({
      ok: true,
      value: {
        appEnv: "test",
        otp: {
          expiryMinutes: 10,
          maxAttempts: 3,
          lockoutMinutes: 30,
          maxPerPhonePerHour: 4,
          maxPerConnectionPerHour: 100,
        },
      },
    });
  });

  it("treats an empty value as unset", () => {
    expect(loadConfig({ APP_ENV: "test", OTP_EXPIRY_MIN: "" })).toEqual({
      ok: true,
      value: { appEnv: "test", otp: DEFAULT_OTP_POLICY },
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

describe("describeConfigError", () => {
  it("explains the failure in French", () => {
    expect(describeConfigError({ kind: "app_env_missing" })).toBe("environnement non défini");
    expect(describeConfigError({ kind: "invalid_setting", key: "OTP_EXPIRY_MIN", value: "0" })).toBe(
      "réglage invalide : OTP_EXPIRY_MIN=0",
    );
    expect(describeConfigError({ kind: "app_env_unknown", value: "recette" })).toBe(
      "environnement inconnu : recette",
    );
  });
});
