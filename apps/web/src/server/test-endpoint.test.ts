import { describe, expect, it } from "vitest";

import { handleTestOtpRequest, TEST_TOKEN_HEADER } from "./test-endpoint";

const SECRETS = { OTP_PEPPER: "p".repeat(32), SESSION_SECRET: "s".repeat(32) };
const TOKEN = "e2e-token";
const url = "http://localhost/api/test/otp?phone=%2B237677123456";
const lastCode = () => "482913";
const call = (
  env: Record<string, string>,
  headers: Record<string, string> = { [TEST_TOKEN_HEADER]: TOKEN },
) => handleTestOtpRequest(new Request(url, { headers }), env, lastCode);

describe("test-only endpoint", () => {
  it.each(["staging", "production"])(
    "answers 404 when APP_ENV is %s, even with the right token",
    (appEnv) => {
      expect(call({ APP_ENV: appEnv, E2E_TEST_TOKEN: TOKEN, ...SECRETS }).status).toBe(404);
    },
  );

  it.each(["local", "test"])(
    "gives the last code when APP_ENV is %s and the token matches",
    async (appEnv) => {
      const response = call({ APP_ENV: appEnv, E2E_TEST_TOKEN: TOKEN });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ code: "482913" });
      expect(response.headers.get("cache-control")).toBe("no-store");
    },
  );

  it("answers 404 without the header, with a wrong token, or when no token is configured", () => {
    expect(call({ APP_ENV: "test", E2E_TEST_TOKEN: TOKEN }, {}).status).toBe(404);
    expect(call({ APP_ENV: "test", E2E_TEST_TOKEN: TOKEN }, { [TEST_TOKEN_HEADER]: "guess" }).status).toBe(
      404,
    );
    expect(call({ APP_ENV: "test" }).status).toBe(404);
    expect(call({ APP_ENV: "test", E2E_TEST_TOKEN: "" }, { [TEST_TOKEN_HEADER]: "" }).status).toBe(404);
  });

  it("answers 404 when APP_ENV is missing or unknown", () => {
    expect(call({ E2E_TEST_TOKEN: TOKEN }).status).toBe(404);
    expect(call({ APP_ENV: "recette", E2E_TEST_TOKEN: TOKEN }).status).toBe(404);
  });

  it("answers 404 for a malformed phone or when nothing was sent", () => {
    const env = { APP_ENV: "test", E2E_TEST_TOKEN: TOKEN };
    const headers = { [TEST_TOKEN_HEADER]: TOKEN };
    expect(
      handleTestOtpRequest(new Request("http://localhost/api/test/otp?phone=677", { headers }), env, lastCode)
        .status,
    ).toBe(404);
    expect(handleTestOtpRequest(new Request(url, { headers }), env, () => undefined).status).toBe(404);
  });
});
