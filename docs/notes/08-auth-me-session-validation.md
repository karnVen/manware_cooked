---
title: "Authenticated Current User Route (GET /api/auth/me)"
tags:
  - auth
  - session-validation
  - cookies
  - nextjs-api
  - myanimelist
  - typescript
  - manware-cooked
date: 2026-12-17
status: completed
---

# 🛡️ Authenticated Current User Route (`GET /api/auth/me`)

> [!abstract] High-Level Summary
> `GET /api/auth/me` is the session-verification gate for the frontend.
> It reads the HTTP-only `mal_session` cookie, decodes and parses the stored OAuth tokens, validates them live against MyAnimeList via `fetchUserProfile(token.access_token)`, and returns either `200 { authenticated: true, user }` or `401 { authenticated: false }`.

---

## 🗺️ Request & Validation Flow

```mermaid
sequenceDiagram
    autonumber
    participant Client as Browser / Frontend HUD
    participant MeRoute as GET /api/auth/me
    participant MAL as MyAnimeList API (/v2/users/@me)

    Client->>MeRoute: GET /api/auth/me (with cookies)
    alt Missing mal_session cookie
        MeRoute-->>Client: 401 { authenticated: false }
    else mal_session cookie present
        MeRoute->>MeRoute: decodeURIComponent + JSON.parse
        alt Malformed JSON
            MeRoute-->>Client: 401 { authenticated: false }
        else Valid MALTokens JSON
            MeRoute->>MAL: fetchUserProfile(token.access_token)
            alt 200 OK
                MAL-->>MeRoute: MALUser + anime_statistics
                MeRoute-->>Client: 200 { authenticated: true, user }
            else Token expired / rejected
                MAL-->>MeRoute: Throws Error
                MeRoute-->>Client: 401 { authenticated: false }
            end
        end
    end
```

---

## 🧠 Key Concepts Mastered

### 1. Guard Clause Before Heavy Work
Checking `if (!sessionCookie)` immediately at the top of `GET` avoids unnecessary decoding, JSON parsing, or external API calls when an unauthenticated visitor hits the route.

### 2. URL-Decoding Cookies (`decodeURIComponent`)
Cookies stored with `encodeURIComponent(JSON.stringify(tokens))` contain percent-encoded characters (like `%7B`, `%22`). Calling `decodeURIComponent(sessionCookie)` restores valid JSON before passing it to `JSON.parse(...)`.

### 3. Unified Failure Handling with `try / catch`
Both `JSON.parse(...)` (corrupted/tampered cookie) and `await fetchUserProfile(...)` (expired/revoked access token) throw on failure. Wrapping both in one `try / catch` block guarantees a consistent `401 { authenticated: false }` response without crashing the route handler.

---

## 💡 Flashcards & Memory Lock-in

> [!question] Q: Why does `GET /api/auth/me` call `fetchUserProfile` instead of just trusting that the `mal_session` cookie exists?
> **A:** A cookie existing on the client doesn't prove the `access_token` inside is still valid or hasn't been revoked/expired on MyAnimeList. Calling `fetchUserProfile` verifies the token live and returns fresh user profile + `anime_statistics` data.

> [!question] Q: What are the three ways `GET /api/auth/me` returns HTTP `401 { authenticated: false }`?
> **A:** (1) `mal_session` cookie is missing, (2) cookie value fails `decodeURIComponent` / `JSON.parse`, or (3) `fetchUserProfile(token.access_token)` throws because MAL rejected the token.
