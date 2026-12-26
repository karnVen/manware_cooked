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
  // TODO 1: Initialize `scoreDistribution` with keys 0..10 all set to 0.
  // TODO 2: Loop through `entries`:
  //   - Increment `scoreDistribution[score]` (guarding 0..10).
  //   - If `score > 0`, track sum & count for `userMeanScore`, and if
  //     `typeof entry.node.mean === "number"`, track `(score - entry.node.mean)` sum & count.
  // TODO 3: Return `{ scoreDistribution, userMeanScore, communityScoreDelta }` rounded with `round2`.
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
       if (typeof entry.node.mean === "number"){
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
  // TODO 1: Build a `Map<string, { count: number; scoreSum: number; ratedCount: number }>()`.
  // TODO 2: For each entry and each `genre` in `entry.node.genres ?? []`:
  //   - Increment `count`.
  //   - If `entry.list_status.score > 0`, add to `scoreSum` and increment `ratedCount`.
  // TODO 3: Convert to `GenreStat[]` (computing `meanScore` with `round2`),
  //         sort by `count` descending (tie-break by `meanScore` descending),
  //         and return `.slice(0, limit)`.
const genreMap = new Map<string, { count: number; scoreSum: number; ratedCount: number }>();
for ( const entry of entries ){
  for ( const genre of entry.node.genres ?? []){
    const current = genreMap.get(genre.name) ?? { count: 0, scoreSum: 0, ratedCount: 0 };
    current.count++ ; 
    if( entry.list_status.score> 0 ){
      current.scoreSum+= entry.list_status.score; 
      current.ratedCount ++; 
    }
    genreMap.set(genre.name, current);

  }
}
  const genreStats: GenreStat[] = Array.from(genreMap.entries()).map(([genre, stats]) => {
    const meanScore = stats.ratedCount > 0 ? round2(stats.scoreSum / stats.ratedCount) : 0;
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
  // TODO 1: Filter/iterate entries where `score > 0` and `typeof node.mean === "number"`.
  // TODO 2: Compute `delta = round2(score - node.mean)`. Keep if `Math.abs(delta) >= minAbsDelta`.
  // TODO 3: Map to `ControversialTake`, sort by `Math.abs(delta)` descending, and slice to `limit`.
const takes: ControversialTake[] = [];
  for (const entry of entries){
    const score = entry.list_status.score;
    const mean = entry.node.mean; 
    
if (score <= 0 || typeof mean !== "number") continue;
const delta = round2(score-mean);
if (Math.abs(delta)>= minAbsDelta){
  takes.push({
    animeId: entry.node.id,

  
title: entry.node.title,

  
userScore: score,

  
communityMean: mean,

  
delta,

  
type: delta > 0 ? "guilty_pleasure" : "hot_take"
  })
}
  }

  takes.sort((a,b)=> Math.abs(b.delta)-Math.abs(a.delta));
  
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
  // TODO: Filter `entry.list_status.status === "dropped"`, map to `DroppedAnimeInsight`,
  //       sort by `episodesWatched` descending, and return `.slice(0, limit)`.
  throw new Error("Not implemented: findNotableDropped");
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
  // TODO: Implement deterministic archetype priority rules:
  //   1. `dropRatePercentage >= 30` -> "Merciless Serial Dropper"
  //   2. `userMeanScore >= 8.5` -> "Everything is a 10/10 Enthusiast"
  //   3. `communityScoreDelta <= -1.0` -> "Pretentious Elitist Gatekeeper"
  //   4. Top genre is "Isekai" -> "Isekai Slime Consumer"
  //   5. Top genre is "Slice of Life" -> "Slice-of-Life Escapist"
  //   6. Top genre is "Action" or "Shounen" -> "Shonen Nostalgia Merchant"
  //   7. Default fallback -> "Mid Enjoyer"
  throw new Error("Not implemented: classifyArchetype");
}

/**
 * Main diagnostics entry point: builds the full `AggregatedUserTaste` object
 * from a user's MAL profile and complete watchlist entries.
 */
export function analyzeUserTaste(
  user: MALUser,
  entries: MALUserAnimeEntry[]
): AggregatedUserTaste {
  // TODO 1: Compute `totalCompleted` and `totalDropped` from `entries`
  //         (or `user.anime_statistics` if present, preferring exact entry counts when non-empty).
  // TODO 2: Compute `dropRatePercentage` = `totalTracked > 0 ? round2((totalDropped / totalTracked) * 100) : 0`.
  // TODO 3: Call `computeScoreStats`, `computeTopGenres`, `findControversialTakes`,
  //         `findNotableDropped`, and `classifyArchetype`.
  // TODO 4: Return the assembled `AggregatedUserTaste` object.
  throw new Error("Not implemented: analyzeUserTaste");
}
