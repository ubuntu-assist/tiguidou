import { services } from "../../../../server/services";
import { handleTestOtpRequest } from "../../../../server/test-endpoint";

export const dynamic = "force-dynamic";

/**
 * Test-only (server/test-endpoint.ts): 404 unless APP_ENV is local or test and the token header matches. The
 * in-memory services are only reached after those checks.
 */
export function GET(request: Request): Response {
  return handleTestOtpRequest(request, process.env, (phone) => services().testOtp?.lastCodeSentTo(phone));
}
