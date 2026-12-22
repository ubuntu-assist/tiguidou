import { describe, expect, it } from "vitest";

import { describeConfigError, loadConfig } from "./config";

describe("loadConfig", () => {
  it.each(["local", "test", "staging", "production"] as const)("accepts APP_ENV=%s", (appEnv) => {
    expect(loadConfig({ APP_ENV: appEnv })).toEqual({ ok: true, value: { appEnv } });
  });

  it.each([{}, { APP_ENV: "" }])("refuses a missing or empty APP_ENV (%o)", (env) => {
    expect(loadConfig(env)).toEqual({ ok: false, error: { kind: "app_env_missing" } });
  });

  it.each(["recette", "Production", " production", "dev"])("refuses an unknown APP_ENV %j", (value) => {
    expect(loadConfig({ APP_ENV: value })).toEqual({ ok: false, error: { kind: "app_env_unknown", value } });
  });
});

describe("describeConfigError", () => {
  it("explains the failure in French", () => {
    expect(describeConfigError({ kind: "app_env_missing" })).toBe("environnement non défini");
    expect(describeConfigError({ kind: "app_env_unknown", value: "recette" })).toBe(
      "environnement inconnu : recette",
    );
  });
});
