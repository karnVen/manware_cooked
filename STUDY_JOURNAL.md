# 📓 Manware Cooked — AI-bou Study & Development Journal

This journal tracks our exact pair-programming progress, lessons learned, architectural decisions, and current checkpoints so we can pick up seamlessly across sessions.

---

## 📌 Project Status Snapshot

- **Project**: Manware Cooked (AI Anime Roast & Profile Diagnostics Engine)
- **Architecture Stack**: Next.js 15+ (App Router), TypeScript, Tailwind/Vanilla CSS, Node.js `crypto`
- **Active Phase**: Phase 1 — Authentication & MyAnimeList OAuth 2.0 PKCE Handshake
- **Core Rule & Protocol**: **AI-bou Student-Led Pair Programming**
  - **Zero spoon-feeding**: The AI explains concepts and guides with targeted questions; **the student writes 100% of the code**.
  - **Test-Driven Loop**: The student codes in the editor, the AI executes the automated test suite and provides diagnostic hints without revealing raw answers.

---

## 📅 Session Log: October 8, 2026

### 🎯 Milestone 1: Global AI-bou Protocol Locked In
- Enforced interactive pedagogical rules across [`AGENTS.md`](file:///z:/home/karnven/AI-bou/AGENTS.md), [`GEMINI.md`](file:///z:/home/karnven/AI-bou/GEMINI.md), and workspace root.
- Reverted all route logic back to interactive scaffolding with clean type definitions and JSDoc instructions.

### 🎯 Milestone 2: Login Route Handler Complete! 🏆
- **File**: [`src/app/api/auth/mal/login/route.ts`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/src/app/api/auth/mal/login/route.ts)
- **Test File**: [`src/app/api/auth/mal/login/route.test.ts`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/src/app/api/auth/mal/login/route.test.ts)
- **Test Status**: **2/2 tests passed (12/12 total passing across test suite)**.

#### 🧠 Concepts Mastered:
1. **Defensive Guard Clauses**:
   - Checking `if (!clientId)` right away to prevent broken external auth flows.
2. **Ephemeral Cookie Persistence**:
   - Securing `mal_code_verifier` and `mal_oauth_state` into HTTP-only, short-lived cookies (600s) on the redirect response before sending the user to MyAnimeList.
3. **Redirect Flow**:
   - Creating a 307 Temporary Redirect using `NextResponse.redirect(authUrl)` and returning the response with attached cookies.

---

### 🎯 Milestone 3: Token Exchange Client (`exchangeCodeForTokens`) Complete! 🏆
- **File**: [`src/lib/mal/client.ts`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/src/lib/mal/client.ts)
- **Test File**: [`src/lib/mal/client.test.ts`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/src/lib/mal/client.test.ts)
- **Test Status**: **2/2 tests passed (14/14 total active passing tests)**.
- **Obsidian Note**: [`docs/notes/03-mal-token-exchange.md`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/docs/notes/03-mal-token-exchange.md)

#### 🧠 Concepts Mastered:
1. **`URLSearchParams` vs JSON for OAuth**:
   - MAL token endpoint requires `application/x-www-form-urlencoded` format containing `client_id`, `code`, `code_verifier`, `grant_type: "authorization_code"`, and `redirect_uri`.
2. **Native Fetch POST Dispatches**:
   - Dispatching the token exchange request, checking `!response.ok`, and deserializing JSON tokens (`access_token`, `refresh_token`, `expires_in`).

---

### 🎯 Milestone 4: Repository Outer Look & README Enhancement (Gakki_Vault Standard) 🏆
- **File**: [`README.md`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/README.md) • [`LICENSE`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/LICENSE)
- **Obsidian Note**: [`docs/notes/04-repository-aesthetic-and-branding.md`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/docs/notes/04-repository-aesthetic-and-branding.md)
- **GitHub Repo**: Updated description and 9 topics (`nextjs`, `typescript`, `oauth2`, `pkce`, `myanimelist`, `ai-roast`, `anime`, `gemini-api`, `alvar-method`) via `gh repo edit`.

#### 🧠 Concepts Mastered:
1. **Visual Hierarchy & Product Branding**:
   - Centered hero banner, `for-the-badge` shields, punchy mission statement, and quick navigation bar.
2. **Dual-Layer Architecture Visualization**:
   - Boxed ASCII pipeline schematics for universal terminal readability + Mermaid sequence diagrams for GitHub/Obsidian rendering.
3. **Data-Dense Metrics Tables**:
   - "At a Glance" matrix organizing framework, auth protocol, security model, and test coverage.

---

### 🎯 Milestone 5: OAuth 2.0 Callback Route & Session Persistence Complete! 🏆
- **File**: [`src/app/api/auth/callback/route.ts`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/src/app/api/auth/callback/route.ts)
- **Test File**: [`src/app/api/auth/callback/route.test.ts`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/src/app/api/auth/callback/route.test.ts)
- **Test Status**: **3/3 tests passed (17/17 total passing tests across entire codebase)**.
- **Obsidian Note**: [`docs/notes/05-oauth-callback-and-session.md`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/docs/notes/05-oauth-callback-and-session.md)

#### 🧠 Concepts Mastered:
1. **CSRF State Verification**:
   - Matching URL `state` with cookie `mal_oauth_state` to prevent cross-site request forgery (returns HTTP 403 on mismatch).
2. **Missing Credential Defensive Checks**:
   - Guarding against missing `code` or `codeVerifier` (returns HTTP 400).
3. **End-to-End Token Exchange**:
   - Exchanging code via `exchangeCodeForTokens()` and sealing the response in `mal_session` cookie (HTTP-only, 31-day lifespan).
4. **Cookie Hygiene**:
   - Deleting ephemeral `mal_oauth_state` and `mal_code_verifier` cookies upon successful login.

---

## 📅 Session Log: November 16, 2026

### 🎯 Milestone 6: Authenticated User Profile Ingestion (`fetchUserProfile`) Complete! 🏆
- **File**: [`src/lib/mal/client.ts`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/src/lib/mal/client.ts)
- **Test File**: [`src/lib/mal/client.test.ts`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/src/lib/mal/client.test.ts)
- **Test Status**: **4/4 tests passed (19/19 total passing tests across entire codebase)**.
- **Obsidian Note**: [`docs/notes/06-mal-user-profile-ingestion.md`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/docs/notes/06-mal-user-profile-ingestion.md)

#### 🧠 Concepts Mastered:
1. **Bearer Authentication Header**:
   - Supplying `Authorization: Bearer <accessToken>` in native fetch headers to authenticate API v2 resource queries.
2. **Selective Statistics Fields**:
   - Querying `?fields=anime_statistics` on `/v2/users/@me` to retrieve lifetime counts (completed, dropped, mean rating, days watched) for AI roast diagnostics.
3. **Defensive Response Handling**:
   - Verifying `!response.ok` before attempting deserialization, capturing error bodies, and throwing descriptive status errors.

---

### 🎯 Milestone 7: Paginated Anime List Ingestion (`fetchUserAnimePage`) Complete! 🏆
- **File**: [`src/lib/mal/client.ts`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/src/lib/mal/client.ts)
- **Test File**: [`src/lib/mal/client.test.ts`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/src/lib/mal/client.test.ts)
- **Test Status**: **7/7 client tests passed (22/22 total passing tests across entire codebase)**.
- **Obsidian Note**: [`docs/notes/07-mal-paginated-animelist-scraper.md`](file:///z:/home/karnven/AI-bou/main-project/manware_cooked/docs/notes/07-mal-paginated-animelist-scraper.md)

#### 🧠 Concepts Mastered:
1. **Limit & Offset Pagination**:
   - Constructing parameterized queries `limit=${limit}&offset=${offset}` to ingest large anime libraries in batches without hitting timeout or response limits.
2. **Comparative Projection Fields**:
   - Fetching `list_status`, `genres`, `mean`, and `num_episodes` for comparing personal scores against global averages.
3. **Consistent Error Guard Architecture**:
   - Applying uniform `!response.ok` checks and error formatting across all external API client endpoints.

---

## 📅 Session Log: December 17, 2026

### 🎯 Milestone 8: Authenticated Current User Route (`GET /api/auth/me`) Complete! 🏆
- **File**: [`src/app/api/auth/me/route.ts`](file:///home/karnven/AI-bou/main-project/manware_cooked/src/app/api/auth/me/route.ts)
- **Test File**: [`src/app/api/auth/me/route.test.ts`](file:///home/karnven/AI-bou/main-project/manware_cooked/src/app/api/auth/me/route.test.ts)
- **Test Status**: **4/4 route tests passed (26/26 total passing tests across entire codebase)**.
- **Obsidian Note**: [`docs/notes/08-auth-me-session-validation.md`](file:///home/karnven/AI-bou/main-project/manware_cooked/docs/notes/08-auth-me-session-validation.md)

#### 🧠 Concepts Mastered:
1. **Guard Clauses & Early 401 Returns**:
   - Checking `request.cookies.get(COOKIE_KEYS.SESSION)?.value` inside `GET` and returning `401 { authenticated: false }` immediately when missing.
2. **URI Decoding & Typed JSON Parsing**:
   - Decoding cookie strings with `decodeURIComponent()` before `JSON.parse(...) as MALTokens`.
3. **Unified `try / catch` Resilience**:
   - Catching both malformed JSON parsing errors and rejected/expired `fetchUserProfile(token.access_token)` calls in one `catch` block to return `401 { authenticated: false }`.

---

### 🎯 Milestone 9: Full Watchlist Aggregator (`fetchFullUserAnimeList`) Complete! 🏆
- **File**: [`src/lib/mal/client.ts`](file:///home/karnven/AI-bou/main-project/manware_cooked/src/lib/mal/client.ts)
- **Test File**: [`src/lib/mal/client.test.ts`](file:///home/karnven/AI-bou/main-project/manware_cooked/src/lib/mal/client.test.ts)
- **Test Status**: **4/4 aggregator tests passed (11/11 client tests; 30/30 total passing tests across entire codebase)**.
- **Obsidian Note**: [`docs/notes/09-mal-full-watchlist-aggregator.md`](file:///home/karnven/AI-bou/main-project/manware_cooked/docs/notes/09-mal-full-watchlist-aggregator.md)

#### 🧠 Concepts Mastered:
1. **Flat Array Aggregation (`...page.data`)**:
   - Understanding the `{ data, paging }` response shape of `MALUserAnimeListResponse` and spreading `page.data` into a single `MALUserAnimeEntry[]` array.
2. **Cursor & Offset Loop Termination**:
   - Advancing `offset += pageSize` when `paging.next` is present and breaking immediately when `paging.next` is absent.
3. **Bounded Pagination Safety Guard**:
   - Enforcing `pageCount < maxPages` so malformed API responses cannot trigger infinite fetch loops.

---

## 📅 Session Log: December 18–28, 2026

### 🎯 Milestone 10: Algorithmic Taste Diagnostics & Archetype Classifier Complete! 🏆
- **File**: [`src/lib/metrics/analyzer.ts`](file:///home/karnven/AI-bou/main-project/manware_cooked/src/lib/metrics/analyzer.ts)
- **Test File**: [`src/lib/metrics/analyzer.test.ts`](file:///home/karnven/AI-bou/main-project/manware_cooked/src/lib/metrics/analyzer.test.ts)
- **Test Status**: **10/10 analyzer tests passed (40/40 total passing tests across entire codebase)**.
- **Obsidian Note**: [`docs/notes/10-taste-diagnostics-and-archetype-engine.md`](file:///home/karnven/AI-bou/main-project/manware_cooked/docs/notes/10-taste-diagnostics-and-archetype-engine.md)

#### 🧠 Concepts Mastered:
1. **Fixed Histogram vs. Dynamic `Map` Aggregation**:
   - Pre-initializing `0..10` buckets in `computeScoreStats` vs. $O(1)$ dynamic genre bucketing with `Map` in `computeTopGenres`.
2. **Runtime Type Guards & Domain Sentinels**:
   - Filtering out MAL unrated `score === 0` sentinels, guarding optional `node.mean?: number`, and avoiding `0 / 0 = NaN`.
3. **Comparator Sorting & Magnitude Ranking**:
   - Multi-key tie-breaking (`b.count - a.count || b.meanScore - a.meanScore`) and sorting by `Math.abs(delta)` for guilty pleasures vs. hot takes.
4. **Priority Rule Engines & End-to-End Assembly**:
   - Ordered persona classification in `classifyArchetype` and orchestrating all diagnostics in `analyzeUserTaste`.

---

## 🚀 Next Starting Point: Phase 4 — Gemini AI Roast Engine & `/api/roast` Route

### 📍 Next Milestone: Roast Prompt Builder & Gemini Client (`src/lib/ai/roast.ts`)
- **Target Types**: [`src/types/roast.ts`](file:///home/karnven/AI-bou/main-project/manware_cooked/src/types/roast.ts)
- **Goal**:
  1. Build calibrated roast prompt instructions for `"mild"`, `"spicy"`, and `"apocalyptic"` `RoastIntensity` levels from `AggregatedUserTaste`.
  2. Call Google Gemini API with structured JSON output matching `RoastResponse` (validated defensively).
  3. Wire `POST /api/roast` and add unit tests with mocked Gemini responses.




