---
title: "Algorithmic Taste Diagnostics & Archetype Classifier"
tags:
  - analytics
  - algorithms
  - data-structures
  - typescript
  - heuristics
  - llm-grounding
  - manware-cooked
date: 2026-12-28
status: completed
---

# 🧠 Algorithmic Taste Diagnostics & Archetype Classifier

> [!abstract] Core Principle
> **LLMs are great comedians and terrible calculators.**
> Before sending a user's anime history to Gemini, `src/lib/metrics/analyzer.ts` transforms raw, noisy `MALUserAnimeEntry[]` records into a deterministic, truth-anchored `AggregatedUserTaste` dossier—preventing arithmetic hallucinations while keeping prompt size small and predictable.

---

## 🗺️ Diagnostics Pipeline Architecture

```mermaid
flowchart LR
    Raw["MALUser + MALUserAnimeEntry[]"] --> S["computeScoreStats<br/>(0–10 Histogram + Means)"]
    Raw --> G["computeTopGenres<br/>(Map Bucket Aggregation)"]
    Raw --> C["findControversialTakes<br/>(Guilty Pleasures & Hot Takes)"]
    Raw --> D["findNotableDropped<br/>(Sunk-Cost Drops)"]
    S --> A["classifyArchetype<br/>(Priority Rule Engine)"]
    G --> A
    S & G & C & D & A --> Out["AggregatedUserTaste<br/>(Grounded LLM Input)"]
```

---

## 🧩 Deep Engineering Concepts

### 1. Fixed-Domain Histograms vs. Dynamic Hash-Map Aggregation
Notice why our first two functions use two completely different data structures:
- **`computeScoreStats` (Known, Fixed Domain `0..10`):**
  We know every possible key upfront (`0` = unrated, `1..10` = ratings). Pre-populating keys `0..10` with `0` guarantees no `undefined` slots and prevents `undefined + 1 = NaN` when rendering bar charts or asserting zero counts.
- **`computeTopGenres` (Unknown, Dynamic Domain):**
  Genre names aren't known ahead of time, and one anime has *many* genres (`genres?: MALGenre[]`). Using `new Map<string, { count, scoreSum, ratedCount }>()` gives **$O(1)$ bucket lookup** per genre without prototype-key collisions—and we accumulate `scoreSum` + `ratedCount` during the loop because you can only divide for the mean *after* seeing every anime!

### 2. Domain Sentinels, Optional Fields & Type Guards
API contracts carry traps if you read them blindly:
- **Sentinel Value (`score === 0`):** On MyAnimeList, `0` means *"unrated"*, **not** *"0 out of 10"*. Counting `0`s in `scoreSum` or `deltaSum` would artificially crush mean scores and treat unrated shows as `-8.5` hate-takes!
- **Optional Field (`entry.node.mean?: number`):** Newly aired or obscure anime may lack a community mean. Checking `typeof entry.node.mean === "number"` acts as both a **runtime guard** (avoiding `score - undefined = NaN`) and a **TypeScript type narrowing guard**.
- **Division-by-Zero Guard (`ratedCount > 0 ? ... : 0`):** Prevents `0 / 0 = NaN` on unrated watchlists.
- **Floating-Point Noise (`round2`):** Subtraction like `8.1 - 7.9` in IEEE-754 floats yields `0.1999999999999993`; rounding to 2 decimals keeps UI stats and assertions clean.

### 3. Comparators, Magnitude Sorting & Tie-Breaking
JavaScript's `.sort((a, b) => ...)` places `a` before `b` if negative, `b` before `a` if positive:
- **Descending Numeric Sort:** `b.value - a.value`
- **Short-Circuit Tie-Breaking (`||`):** In `b.count - a.count || b.meanScore - a.meanScore`, when two genres tie (`b.count - a.count === 0`, which is falsy!), JS automatically falls through to `b.meanScore - a.meanScore`.
- **Magnitude Sort (`Math.abs`):** In `findControversialTakes`, `-4.0` (hot take) is a bigger disagreement than `+2.0` (guilty pleasure), so we sort by `Math.abs(b.delta) - Math.abs(a.delta)`.

### 4. Priority-Ordered Rule Engines (`classifyArchetype`)
When classification rules overlap (e.g., someone drops `35%` of shows *and* rates remaining shows `9.0`), **evaluation order defines product semantics**:
1. Behavioral extremes first (`dropRatePercentage >= 30`, `userMeanScore >= 8.5`, `communityScoreDelta <= -1.0`).
2. Dominant genre taste second (`topGenres[0]?.genre` via optional chaining `?.` so an empty list never throws).
3. Safe default fallback last (`"Mid Enjoyer"`).

---

## 🛠️ Bugs Caught & Lessons Internalized Across Phase 3

> [!tip] Real Debugging Signals Mastered
> 1. **Loop-Scoped `const` vs. Function-Scoped `let`:** Accumulators (`scoreSum`, `ratedCount`) must sit *outside* the setup loop and use `let` so they survive and update across iterations.
> 2. **Overwriting (`=`) vs. Accumulating (`+=`) & Missing `++`:** `deltaSum = ...` overwrote the previous total on every iteration; `current.ratedCount;` without `++` was a silent no-op!
> 3. **Block-Scoped `const` in `if / else`:** Declaring `const meanScore` separately inside `if { ... }` and `else { ... }` hides it from the outer `return`—a single ternary (`const meanScore = cond ? a : b`) keeps scope flat.
> 4. **Arrow Function Object Literals (`({ ... })`):** In `.map((x) => ({ ... }))`, wrapping `{ ... }` in `(...)` distinguishes returning an object from opening a function body; forgetting commas inside `{ ... }` breaks parsing.
> 5. **Statements (`if`) vs. Expressions (`.filter(fn)`):** `if (...)` doesn't return a value; `.filter((entry) => predicate)` passes each element into a boolean test callback.

---

## 💡 Active-Recall Flashcards

> [!question] Q1: Why shouldn't we send raw `MALUserAnimeEntry[]` directly to Gemini to compute averages and counts?
> **A:** Token cost explodes and LLMs hallucinate arithmetic across hundreds of items. Computing deterministic `AggregatedUserTaste` in TypeScript guarantees 100% accurate stats and feeds Gemini compact, verified facts to roast.

> [!question] Q2: Why must `if (typeof entry.node.mean === "number")` sit *inside* `if (score > 0)` in `computeScoreStats`?
> **A:** If an anime is unrated (`score === 0`) and has a community mean of `8.5`, computing `0 - 8.5 = -8.5` outside `score > 0` falsely treats unrated shows as massive negative hot takes.

> [!question] Q3: How does `b.count - a.count || b.meanScore - a.meanScore` break ties in one expression?
> **A:** When counts are equal, `b.count - a.count` evaluates to `0` (falsy in JavaScript), causing `||` to evaluate and return `b.meanScore - a.meanScore`.

> [!question] Q4: Why does `findControversialTakes` sort by `Math.abs(b.delta) - Math.abs(a.delta)` instead of `b.delta - a.delta`?
> **A:** Because a `-4.0` hot take is a larger divergence from community consensus than a `+2.0` guilty pleasure, even though `-4.0 < 2.0` numerically.

> [!question] Q5: Why do we write `params.topGenres[0]?.genre` with `?.` in `classifyArchetype`?
> **A:** If a user watched zero shows or no shows had genres, `topGenres` is empty `[]`, making `topGenres[0]` `undefined`. Optional chaining (`?.`) safely returns `undefined` instead of throwing a `TypeError`.
