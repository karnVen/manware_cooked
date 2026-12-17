import { NextRequest, NextResponse } from "next/server";
import { COOKIE_KEYS } from "@/lib/mal/session";
import { fetchUserProfile } from "@/lib/mal/client";
import { MALTokens } from "@/types/mal";

/**
 * GET /api/auth/me
 * 
 * Session Validation & Profile Ingestion Endpoint:
 * 1. Reads the `mal_session` HTTP-only cookie from the incoming request.
 * 2. If cookie is missing or cannot be parsed as JSON -> returns 401 { authenticated: false }.
 * 3. Extracts `access_token` and calls `fetchUserProfile(accessToken)`.
 * 4. If profile fetch succeeds -> returns 200 { authenticated: true, user }.
 * 5. If profile fetch throws an error (e.g. expired token) -> returns 401 { authenticated: false }.
 */

export async function GET(request: NextRequest) {
  const sessionCookie = request.cookies.get(COOKIE_KEYS.SESSION)?.value;
  if (!sessionCookie) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401 }
    );
  }

  try {
    const decode = decodeURIComponent(sessionCookie);
    const token = JSON.parse(decode) as MALTokens;
    const user = await fetchUserProfile(token.access_token);

    return NextResponse.json(
      { authenticated: true, user },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { authenticated: false },
      { status: 401 }
    );
  }
}
