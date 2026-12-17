import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { COOKIE_KEYS } from "@/lib/mal/session";

describe("GET /api/auth/me", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("should return 401 when session cookie is missing", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/me");
    const response = await GET(req);

    assert.equal(response.status, 401);
    const body = await response.json();
    assert.equal(body.authenticated, false);
  });

  it("should return 401 when session cookie contains malformed JSON", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/me", {
      headers: {
        cookie: `${COOKIE_KEYS.SESSION}=not-valid-json`,
      },
    });
    const response = await GET(req);

    assert.equal(response.status, 401);
    const body = await response.json();
    assert.equal(body.authenticated, false);
  });

  it("should return 200 with user profile when valid session cookie exists", async () => {
    const mockUser = {
      id: 999,
      name: "GakkiTester",
      picture: "https://myanimelist.net/images/user.jpg",
      anime_statistics: {
        num_items_completed: 120,
        mean_score: 8.5,
      },
    };

    const mockTokens = {
      access_token: "valid_session_access_token",
      refresh_token: "valid_refresh_token",
      expires_in: 3600,
      token_type: "Bearer",
    };

    let capturedUrl = "";
    let capturedAuthHeader = "";

    globalThis.fetch = async (url, options) => {
      capturedUrl = url.toString();
      capturedAuthHeader = (options?.headers as Record<string, string>)?.["Authorization"] || "";
      return new Response(JSON.stringify(mockUser), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const req = new NextRequest("http://localhost:3000/api/auth/me", {
      headers: {
        cookie: `${COOKIE_KEYS.SESSION}=${encodeURIComponent(JSON.stringify(mockTokens))}`,
      },
    });

    const response = await GET(req);
    assert.equal(response.status, 200);

    const body = await response.json();
    assert.equal(body.authenticated, true);
    assert.deepEqual(body.user, mockUser);
    assert.match(capturedUrl, /users\/@me\?fields=anime_statistics/);
    assert.equal(capturedAuthHeader, "Bearer valid_session_access_token");
  });

  it("should return 401 when fetchUserProfile fails (e.g. token expired on MAL)", async () => {
    const mockTokens = {
      access_token: "expired_token",
      refresh_token: "refresh_token",
      expires_in: 3600,
      token_type: "Bearer",
    };

    globalThis.fetch = async () => {
      return new Response("Unauthorized", { status: 401 });
    };

    const req = new NextRequest("http://localhost:3000/api/auth/me", {
      headers: {
        cookie: `${COOKIE_KEYS.SESSION}=${encodeURIComponent(JSON.stringify(mockTokens))}`,
      },
    });

    const response = await GET(req);
    assert.equal(response.status, 401);

    const body = await response.json();
    assert.equal(body.authenticated, false);
  });
});
