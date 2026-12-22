import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "./server/sessions";

/**
 * Sliding session (docs/10): every page visit sends the session cookie back with a fresh 30-day lifetime. The
 * server-side session is extended when it is read; an invalid cookie is simply ignored there.
 */
export function proxy(request: NextRequest): NextResponse {
  const response = NextResponse.next();
  const session = request.cookies.get(SESSION_COOKIE);
  if (session !== undefined) response.cookies.set(SESSION_COOKIE, session.value, SESSION_COOKIE_OPTIONS);
  return response;
}

export const config = {
  matcher: ["/((?!_next/|api/|favicon.ico|icon.svg|apple-icon.png|brand/).*)"],
};
