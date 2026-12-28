/**
 * Algorithmic Taste Diagnostics & Archetype Classifier
 *
 * Converts raw MyAnimeList profile & watchlist entries into deterministic
 * statistical diagnostics (`AggregatedUserTaste`) before sending to the LLM.
 */

import { MALUser, MALUserAnimeEntry } from "@/types/mal";
import {
  AggregatedUserTaste,
  ArchetypeProfile,
  ControversialTake,
  DroppedAnimeInsight,
  GenreStat,
  ScoreDistribution,
} from "@/types/metrics";

/** Rounds a number to 2 decimal places. */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes score histogram (0-10), user mean score (excluding unrated 0s),
 * and mean delta against community scores (`userScore - communityMean`).
 */
export function computeScoreStats(entries: MALUserAnimeEntry[]): {
  scoreDistribution: ScoreDistribution;
  userMeanScore: number;
  communityScoreDelta: number;
} {
  const scoreDistribution: ScoreDistribution = {};
  for (let s = 0; s <= 10; s++) {
    scoreDistribution[s] = 0;
  }

  let scoreSum = 0;
  let ratedCount = 0;
  let deltaSum = 0;
  let deltaCount = 0;

  for (const entry of entries) {
    const score = entry.list_status.score;
    if (score >= 0 && score <= 10) {
      scoreDistribution[score]++;
    }

    if (score > 0) {
      scoreSum += score;
      ratedCount++;
      if (typeof entry.node.mean === "number") {
        deltaSum += score - entry.node.mean;
        deltaCount++;
      }
    }
  }

  const userMeanScore = ratedCount > 0 ? round2(scoreSum / ratedCount) : 0;
  const communityScoreDelta = deltaCount > 0 ? round2(deltaSum / deltaCount) : 0;

  return { scoreDistribution, userMeanScore, communityScoreDelta };
}

/**
 * Aggregates entry counts and rated mean scores by genre,
 * returning the top `limit` genres sorted by count descending.
 */
export function computeTopGenres(
  entries: MALUserAnimeEntry[],
  limit = 5
): GenreStat[] {
  const genreMap = new Map<
    string,
    { count: number; scoreSum: number; ratedCount: number }
  >();

  for (const entry of entries) {
    for (const genre of entry.node.genres ?? []) {
      const current = genreMap.get(genre.name) ?? {
        count: 0,
        scoreSum: 0,
        ratedCount: 0,
      };
      current.count++;
      if (entry.list_status.score > 0) {
        current.scoreSum += entry.list_status.score;
        current.ratedCount++;
      }
      genreMap.set(genre.name, current);
    }
  }

  const genreStats: GenreStat[] = Array.from(genreMap.entries()).map(
    ([genre, stats]) => {
      const meanScore =
        stats.ratedCount > 0 ? round2(stats.scoreSum / stats.ratedCount) : 0;
      return { genre, count: stats.count, meanScore };
    }
  );

  genreStats.sort((a, b) => b.count - a.count || b.meanScore - a.meanScore);
  return genreStats.slice(0, limit);
}

/**
 * Finds entries where the user's rating diverges strongly from the MAL community mean.
 * `delta > 0` => "guilty_pleasure"; `delta < 0` => "hot_take".
 */
export function findControversialTakes(
  entries: MALUserAnimeEntry[],
  minAbsDelta = 1.5,
  limit = 5
): ControversialTake[] {
  const takes: ControversialTake[] = [];

  for (const entry of entries) {
    const score = entry.list_status.score;
    const mean = entry.node.mean;
    if (score <= 0 || typeof mean !== "number") continue;

    const delta = round2(score - mean);
    if (Math.abs(delta) >= minAbsDelta) {
      takes.push({
        animeId: entry.node.id,
        title: entry.node.title,
        userScore: score,
        communityMean: mean,
        delta,
        type: delta > 0 ? "guilty_pleasure" : "hot_take",
      });
    }
  }

  takes.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return takes.slice(0, limit);
}

/**
 * Extracts dropped shows sorted by `episodesWatched` descending
 * (sunk-cost drops like quitting at episode 85 are the funniest!).
 */
export function findNotableDropped(
  entries: MALUserAnimeEntry[],
  limit = 5
): DroppedAnimeInsight[] {
  const droppedEntries = entries.filter(
    (entry) => entry.list_status.status === "dropped"
  );

  const insights: DroppedAnimeInsight[] = droppedEntries.map((entry) => ({
    animeId: entry.node.id,
    title: entry.node.title,
    episodesWatched: entry.list_status.num_watched_episodes,
    totalEpisodes: entry.node.num_episodes,
  }));

  insights.sort((a, b) => b.episodesWatched - a.episodesWatched);
  return insights.slice(0, limit);
}

/**
 * Classifies a user into one of the `AnimeArchetype` personas based on their stats.
 */
export function classifyArchetype(params: {
  dropRatePercentage: number;
  userMeanScore: number;
  communityScoreDelta: number;
  topGenres: GenreStat[];
}): ArchetypeProfile {
  const topGenre = params.topGenres[0]?.genre;

  if (params.dropRatePercentage >= 30) {
    return {
      archetype: "Merciless Serial Dropper",
      confidenceScore: 0.9,
      tagline: "Commitment issues at 24 frames per second.",
      primaryTrait: "Drops shows mid-arc without blinking",
      secondaryTrait: "Episode 3 survivor rate: critical",
    };
  }

  if (params.userMeanScore >= 8.5) {
    return {
      archetype: "Everything is a 10/10 Enthusiast",
      confidenceScore: 0.85,
      tagline: "If it moves and has subtitles, it's a masterpiece.",
      primaryTrait: "Inflated score generosity",
      secondaryTrait: "Allergic to ratings below 8",
    };
  }

  if (params.communityScoreDelta <= -1.0) {
    return {
      archetype: "Pretentious Elitist Gatekeeper",
      confidenceScore: 0.85,
      tagline: "Your favorite anime is mid and they'll tell you why.",
      primaryTrait: "Harsh critic vs community average",
      secondaryTrait: "Only respects obscure 90s OVAs",
    };
  }

  if (topGenre === "Isekai") {
    return {
      archetype: "Isekai Slime Consumer",
      confidenceScore: 0.8,
      tagline: "Got hit by Truck-kun and never left the fantasy tavern.",
      primaryTrait: "Addicted to overpowered protagonists",
      secondaryTrait: "Watches every seasonal dungeon clone",
    };
  }

  if (topGenre === "Slice of Life") {
    return {
      archetype: "Slice-of-Life Escapist",
      confidenceScore: 0.8,
      tagline: "Watches cute characters drink tea to avoid real life.",
      primaryTrait: "Allergic to plot tension",
      secondaryTrait: "Cozy healing-anime binge mode",
    };
  }

  if (topGenre === "Action" || topGenre === "Shounen") {
    return {
      archetype: "Shonen Nostalgia Merchant",
      confidenceScore: 0.8,
      tagline: "Still waiting for the next 15-minute power-up scream.",
      primaryTrait: "Tournament-arc loyalist",
      secondaryTrait: "Runs purely on battle hype",
    };
  }

  return {
    archetype: "Mid Enjoyer",
    confidenceScore: 0.7,
    tagline: "Perfectly balanced—neither trash nor peak, just vibes.",
    primaryTrait: "Follows the mainstream current",
    secondaryTrait: "Predictable seasonal taste",
  };
}

/**
 * Main diagnostics entry point: builds the full `AggregatedUserTaste` object
 * from a user's MAL profile and complete watchlist entries.
 */
export function analyzeUserTaste(
  user: MALUser,
  entries: MALUserAnimeEntry[]
): AggregatedUserTaste {
  const totalCompleted =
    entries.length > 0
      ? entries.filter((e) => e.list_status.status === "completed").length
      : (user.anime_statistics?.num_items_completed ?? 0);
  const totalDropped =
    entries.length > 0
      ? entries.filter((e) => e.list_status.status === "dropped").length
      : (user.anime_statistics?.num_items_dropped ?? 0);
  const totalTracked =
    entries.length > 0 ? entries.length : (user.anime_statistics?.num_items ?? 0);

  const dropRatePercentage =
    totalTracked > 0 ? round2((totalDropped / totalTracked) * 100) : 0;

  const { scoreDistribution, userMeanScore, communityScoreDelta } =
    computeScoreStats(entries);
  const topGenres = computeTopGenres(entries);
  const controversialTakes = findControversialTakes(entries);
  const notableDropped = findNotableDropped(entries);
  const archetype = classifyArchetype({
    dropRatePercentage,
    userMeanScore,
    communityScoreDelta,
    topGenres,
  });

  return {
    username: user.name,
    daysWatched: user.anime_statistics?.num_days_watched ?? 0,
    totalCompleted,
    totalDropped,
    dropRatePercentage,
    userMeanScore,
    communityScoreDelta,
    scoreDistribution,
    topGenres,
    controversialTakes,
    notableDropped,
    archetype,
  };
}
