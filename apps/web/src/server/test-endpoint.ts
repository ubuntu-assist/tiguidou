/*
 * Test-only endpoint: the e2e run reads the last code the fake sender "sent" (docs/10). It answers only when
 * APP_ENV is local or test AND the request carries the E2E_TEST_TOKEN value in the x-e2e-test-token header;
 * everything else, including staging and production whatever the headers, is a plain 404.
 */
import { loadConfig } from "@tiguidou/config";
import type { PhoneE164 } from "@tiguidou/domain";

import { constantTimeEqual } from "./crypto";

export const TEST_TOKEN_HEADER = "x-e2e-test-token";

const notFound = () => new Response("Not Found", { status: 404 });

export function handleTestOtpRequest(
  request: Request,
  env: Readonly<Record<string, string | undefined>>,
  lastCodeSentTo: (phone: PhoneE164) => string | undefined,
): Response {
  const config = loadConfig(env);
  if (!config.ok || (config.value.appEnv !== "local" && config.value.appEnv !== "test")) return notFound();
  const expected = config.value.e2eTestToken;
  const given = request.headers.get(TEST_TOKEN_HEADER);
  if (expected === null || given === null || !constantTimeEqual(given, expected)) return notFound();
  const phone = new URL(request.url).searchParams.get("phone") ?? "";
  if (!/^\+\d{8,15}$/.test(phone)) return notFound();
  const code = lastCodeSentTo(phone as PhoneE164);
  return code === undefined
    ? notFound()
    : Response.json({ code }, { headers: { "cache-control": "no-store" } });
}
