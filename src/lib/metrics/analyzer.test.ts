import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MALUser, MALUserAnimeEntry } from "@/types/mal";
import {
  analyzeUserTaste,
  classifyArchetype,
  computeScoreStats,
  computeTopGenres,
  findControversialTakes,
  findNotableDropped,
} from "./analyzer";

const makeEntry = (overrides: {
  id?: number;
  title?: string;
  mean?: number;
  genres?: string[];
  numEpisodes?: number;
  status?: "watching" | "completed" | "on_hold" | "dropped" | "plan_to_watch";
  score?: number;
  watchedEpisodes?: number;
}): MALUserAnimeEntry => ({
  node: {
    id: overrides.id ?? 1,
    title: overrides.title ?? "Test Anime",
    mean: overrides.mean,
    genres: (overrides.genres ?? ["Action"]).map((name, idx) => ({ id: idx + 1, name })),
    num_episodes: overrides.numEpisodes ?? 12,
  },
  list_status: {
    status: overrides.status ?? "completed",
    score: overrides.score ?? 8,
    num_watched_episodes: overrides.watchedEpisodes ?? 12,
    is_rewatching: false,
    updated_at: "2026-01-01T00:00:00Z",
  },
});

describe("Taste Analyzer - computeScoreStats", () => {
  it("should build 0-10 score distribution and ignore unrated 0s in mean score", () => {
    const entries = [
      makeEntry({ score: 10, mean: 8.0 }), // delta +2.0
      makeEntry({ score: 6, mean: 7.0 }),  // delta -1.0
      makeEntry({ score: 0, mean: 8.5 }),  // unrated: included in distribution[0], excluded from mean
    ];

    const stats = computeScoreStats(entries);

    assert.equal(stats.scoreDistribution[10], 1);
    assert.equal(stats.scoreDistribution[6], 1);
    assert.equal(stats.scoreDistribution[0], 1);
    assert.equal(stats.scoreDistribution[5], 0);
    assert.equal(stats.userMeanScore, 8);
    assert.equal(stats.communityScoreDelta, 0.5);
  });

  it("should return 0 means when no entries are rated", () => {
    const stats = computeScoreStats([makeEntry({ score: 0, mean: 8.0 })]);
    assert.equal(stats.userMeanScore, 0);
    assert.equal(stats.communityScoreDelta, 0);
  });
});

describe("Taste Analyzer - computeTopGenres", () => {
  it("should aggregate counts and rated mean scores sorted by count descending", () => {
    const entries = [
      makeEntry({ genres: ["Action", "Sci-Fi"], score: 10 }),
      makeEntry({ genres: ["Action"], score: 8 }),
      makeEntry({ genres: ["Comedy"], score: 0 }), // unrated
      makeEntry({ genres: ["Sci-Fi"], score: 6 }),
    ];

    const top = computeTopGenres(entries, 2);

    assert.equal(top.length, 2);
    assert.deepEqual(top[0], { genre: "Action", count: 2, meanScore: 9 });
    assert.deepEqual(top[1], { genre: "Sci-Fi", count: 2, meanScore: 8 });
  });
});

describe("Taste Analyzer - findControversialTakes", () => {
  it("should classify guilty pleasures and hot takes sorted by absolute delta", () => {
    const entries = [
      makeEntry({ id: 1, title: "Trash Isekai", score: 10, mean: 5.5 }),   // +4.5 guilty_pleasure
      makeEntry({ id: 2, title: "Beloved Classic", score: 5, mean: 9.0 }), // -4.0 hot_take
      makeEntry({ id: 3, title: "Mild Agree", score: 8, mean: 7.5 }),      // +0.5 ignored
      makeEntry({ id: 4, title: "Unrated", score: 0, mean: 8.0 }),         // unrated ignored
    ];

    const takes = findControversialTakes(entries, 1.5, 5);

    assert.equal(takes.length, 2);
    assert.equal(takes[0].title, "Trash Isekai");
    assert.equal(takes[0].type, "guilty_pleasure");
    assert.equal(takes[0].delta, 4.5);

    assert.equal(takes[1].title, "Beloved Classic");
    assert.equal(takes[1].type, "hot_take");
    assert.equal(takes[1].delta, -4);
  });
});

describe("Taste Analyzer - findNotableDropped", () => {
  it("should return dropped anime sorted by most episodes watched before dropping", () => {
    const entries = [
      makeEntry({ id: 1, title: "Early Drop", status: "dropped", watchedEpisodes: 2, numEpisodes: 12 }),
      makeEntry({ id: 2, title: "Completed Show", status: "completed", watchedEpisodes: 24, numEpisodes: 24 }),
      makeEntry({ id: 3, title: "Sunk Cost Drop", status: "dropped", watchedEpisodes: 85, numEpisodes: 100 }),
    ];

    const dropped = findNotableDropped(entries, 5);

    assert.equal(dropped.length, 2);
    assert.deepEqual(dropped[0], {
      animeId: 3,
      title: "Sunk Cost Drop",
      episodesWatched: 85,
      totalEpisodes: 100,
    });
    assert.equal(dropped[1].title, "Early Drop");
  });
});

describe("Taste Analyzer - classifyArchetype", () => {
  it("should prioritize high drop rate as Merciless Serial Dropper", () => {
    const profile = classifyArchetype({
      dropRatePercentage: 35,
      userMeanScore: 9.0,
      communityScoreDelta: 1.0,
      topGenres: [{ genre: "Action", count: 10, meanScore: 9 }],
    });
    assert.equal(profile.archetype, "Merciless Serial Dropper");
  });

  it("should classify inflated raters as Everything is a 10/10 Enthusiast", () => {
    const profile = classifyArchetype({
      dropRatePercentage: 5,
      userMeanScore: 8.8,
      communityScoreDelta: 1.2,
      topGenres: [{ genre: "Comedy", count: 10, meanScore: 8.8 }],
    });
    assert.equal(profile.archetype, "Everything is a 10/10 Enthusiast");
  });

  it("should classify harsh critics as Pretentious Elitist Gatekeeper", () => {
    const profile = classifyArchetype({
      dropRatePercentage: 10,
      userMeanScore: 6.2,
      communityScoreDelta: -1.4,
      topGenres: [{ genre: "Drama", count: 8, meanScore: 6.2 }],
    });
    assert.equal(profile.archetype, "Pretentious Elitist Gatekeeper");
  });

  it("should fall back to genre-based archetypes and Mid Enjoyer", () => {
    assert.equal(
      classifyArchetype({
        dropRatePercentage: 5,
        userMeanScore: 7.4,
        communityScoreDelta: 0.1,
        topGenres: [{ genre: "Slice of Life", count: 12, meanScore: 7.4 }],
      }).archetype,
      "Slice-of-Life Escapist"
    );

    assert.equal(
      classifyArchetype({
        dropRatePercentage: 5,
        userMeanScore: 7.2,
        communityScoreDelta: 0.0,
        topGenres: [{ genre: "Mystery", count: 4, meanScore: 7.2 }],
      }).archetype,
      "Mid Enjoyer"
    );
  });
});

describe("Taste Analyzer - analyzeUserTaste", () => {
  it("should assemble complete AggregatedUserTaste diagnostics", () => {
    const user: MALUser = {
      id: 42,
      name: "KarnTest",
      anime_statistics: {
        num_items_watching: 1,
        num_items_completed: 2,
        num_items_on_hold: 0,
        num_items_dropped: 1,
        num_items_plan_to_watch: 0,
        num_items: 4,
        num_days_watched: 12.5,
        num_days_watching: 0.5,
        num_days_completed: 11.0,
        num_days_on_hold: 0,
        num_days_dropped: 1.0,
        num_days: 12.5,
        mean_score: 8.5,
      },
    };

    const entries = [
      makeEntry({ id: 1, title: "Show A", genres: ["Action"], status: "completed", score: 9, mean: 7.0 }),
      makeEntry({ id: 2, title: "Show B", genres: ["Action"], status: "completed", score: 8, mean: 7.5 }),
      makeEntry({ id: 3, title: "Show C", genres: ["Drama"], status: "dropped", score: 0, watchedEpisodes: 5, numEpisodes: 12 }),
    ];

    const taste = analyzeUserTaste(user, entries);

    assert.equal(taste.username, "KarnTest");
    assert.equal(taste.daysWatched, 12.5);
    assert.equal(taste.totalCompleted, 2);
    assert.equal(taste.totalDropped, 1);
    assert.equal(taste.dropRatePercentage, 33.33);
    assert.equal(taste.userMeanScore, 8.5);
    assert.equal(taste.topGenres[0].genre, "Action");
    assert.equal(taste.controversialTakes[0].title, "Show A");
    assert.equal(taste.notableDropped[0].title, "Show C");
    assert.equal(taste.archetype.archetype, "Merciless Serial Dropper");
  });
});
