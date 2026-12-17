---
title: "Authenticated Current User Route (GET /api/auth/me)"
tags:
  - auth
  - session-validation
  - security-architecture
  - cookies
  - nextjs-api
  - myanimelist
  - typescript
  - manware-cooked
date: 2026-12-17
status: completed
---

# 🛡️ Authenticated Current User Route (`GET /api/auth/me`)

> [!abstract] Core Principle
> **Possession of a cookie is not proof of an active session.**
> `GET /api/auth/me` is the server-side **trust boundary** that translates an opaque browser cookie (`mal_session`) into live, verified identity from MyAnimeList (`fetchUserProfile`). It enforces **fail-closed** security: any missing, corrupted, or rejected credential collapses uniformly to `401 { authenticated: false }`.

---

## 🗺️ Trust Boundary & Validation Pipeline

```mermaid
sequenceDiagram
    autonumber
    participant Client as Browser / Frontend HUD
    participant MeRoute as GET /api/auth/me (Trust Boundary)
    participant MAL as MyAnimeList API (/v2/users/@me)

    Client->>MeRoute: GET /api/auth/me (Cookie: mal_session=...)
    Note over MeRoute: Layer 1: Presence Guard
    alt Missing mal_session cookie
        MeRoute-->>Client: 401 { authenticated: false }
    else mal_session present
        Note over MeRoute: Layer 2: Deserialization Boundary (try/catch)
        MeRoute->>MeRoute: decodeURIComponent → JSON.parse as MALTokens
        alt Malformed URI or JSON
            MeRoute-->>Client: 401 { authenticated: false }
        else Parsed MALTokens
            Note over MeRoute: Layer 3: Live IdP Introspection
            MeRoute->>MAL: GET /v2/users/@me?fields=anime_statistics<br/>Authorization: Bearer <access_token>
            alt 200 OK (Token Active)
                MAL-->>MeRoute: MALUser + anime_statistics
                MeRoute-->>Client: 200 { authenticated: true, user }
            else 401 / Network / Upstream Failure
                MAL-->>MeRoute: Throws Error
                MeRoute-->>Client: 401 { authenticated: false }
            end
        end
    end
```

---

## 🧠 Deep Architectural Concepts

### 1. Cookie Possession vs. Live Token Introspection
A client-held cookie (`mal_session`) only proves the user *logged in once in the past*. Between that login and today's request:
- The `access_token` may have **expired** (`expires_in` elapsed).
- The user may have **revoked** the app in their MyAnimeList account settings.
- The cookie payload may have been **corrupted or tampered with**.

Calling `fetchUserProfile(token.access_token)` performs **live token introspection** against the Identity Provider (MAL). You pay one extra network hop in exchange for authoritative freshness—fresh `anime_statistics` and immediate revocation awareness.

### 2. Data Representation Across Boundaries (Encoding Stack)
Cookies (RFC 6265) forbid raw characters like whitespace, semicolons (`;`), and commas (`,`), and double quotes (`"`) inside JSON can break naive parsers. That creates a deliberate three-layer encoding pipeline:

| Direction | Step 1 | Step 2 | Result |
| :--- | :--- | :--- | :--- |
| **Save (`/api/auth/callback`)** | `JSON.stringify(tokens)` | `encodeURIComponent(...)` | Cookie-safe percent-encoded string |
| **Read (`/api/auth/me`)** | `decodeURIComponent(cookie)` | `JSON.parse(...)` | Typed `MALTokens` object |

> [!warning] TypeScript Type Assertions Are Not Runtime Validators
> Writing `JSON.parse(decode) as MALTokens` tells the TypeScript compiler *"trust me, this is `MALTokens`"*—it checks **zero** fields at runtime! If `token` parsed to `{}` or `"hello"`, `token.access_token` becomes `undefined`, and MAL's `Bearer undefined` rejection inside `fetchUserProfile` becomes your runtime safety net.

### 3. Fail-Closed Design & Uniform Error Surfaces
Notice that **all three** failure modes—missing cookie, invalid JSON, and rejected token—return the exact same HTTP `401` body (`{ authenticated: false }`):
- **Why fail-closed?** If anything inside `try` throws (syntax error, URI error, HTTP 401/500 from MAL), execution aborts straight into `catch`, never accidentally granting access.
- **Why uniform responses?** Never tell an external caller *"JSON parse failed"* vs *"MAL rejected token."* Leaking internal failure distinctions helps attackers probe how tokens are structured and validated.

### 4. Early Guard Clauses & Lexical Scope
Checking `if (!sessionCookie) return ...` before entering `try / catch` accomplishes two things:
1. **Performance:** Avoids spawning try/catch frames, decoding strings, or parsing empty values for anonymous visitors.
2. **Readability (Shallow Nesting):** Every line after the guard can assume `sessionCookie` is a non-empty `string` (TypeScript narrows `string | undefined` → `string` automatically!).

---

## 🛠️ Bugs Caught & Lessons Internalized Today

> [!tip] Real Debugging Signals from This Session
> 1. **Lexical Scope & Rogue Auto-Imports:** Writing `request.cookies...` *outside* `export async function GET(request: NextRequest)` caused the editor to auto-import `request` from `"node:http"`—a completely different object! Always check top-level imports when an unfamiliar symbol appears.
> 2. **Forgetting `return` on Early Exits:** Calling `NextResponse.json(...)` without `return` constructs a Response object and discards it, letting execution fall off the end of the function and return `undefined` (`Cannot read properties of undefined (reading 'status')`).
> 3. **Exact Standard-Library Names (`URI` vs `URL`):** JavaScript's built-in percent-decoder is `decodeURIComponent` (**URI** = Uniform Resource Identifier), *not* `decodeURLComponent`. Inside a `try/catch`, a `ReferenceError` on a misspelled global gets silently swallowed into `401`, making valid sessions fail mysteriously!

---

## 💡 Active-Recall Flashcards

> [!question] Q1: Why must `GET /api/auth/me` use `decodeURIComponent` before `JSON.parse`, and what happens if `decodeURIComponent` throws on malformed `%` sequences?
> **A:** Because `/api/auth/callback` stores the JSON string wrapped in `encodeURIComponent` to keep cookie characters RFC-compliant. Putting `decodeURIComponent` inside `try / catch` ensures malformed percent-encoding (a `URIError`) is caught cleanly and returns `401 { authenticated: false }` instead of a `500` crash.

> [!question] Q2: Suppose a `try / catch` block hides a typo like `decodeURLComponent`. Why is that bug extra dangerous in auth handlers?
> **A:** Because a generic `catch` treats *every* thrown exception—including `ReferenceError` or `TypeError` bugs in your own code—the exact same way as an expired token: it returns `401`. Without unit tests covering the valid-session `200` path, the route looks "working" on unauthenticated requests while silently locking out every real user.

> [!question] Q3: Why return `{ authenticated: false }` with status `401` for both missing cookies and expired MAL tokens instead of detailed error messages?
> **A:** Uniform `401` responses prevent information leakage (attackers can't distinguish malformed payloads from expired tokens) and keep frontend auth checks simple: `res.ok` / `data.authenticated` is the single boolean contract.

> [!question] Q4: What does `as MALTokens` actually guarantee at runtime?
> **A:** Nothing—TypeScript type assertions are erased during compilation. Runtime safety here comes from `JSON.parse` throwing on invalid syntax and `fetchUserProfile` failing with `401` if `access_token` is missing or invalid (though stricter apps validate decoded payloads with a schema like `zod`).
