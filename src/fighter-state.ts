// What a hit does to the fighter. Every hit goes through FlightScene.strikeFighter (src/main.ts), which
// asks here what it costs.
import { terrainHitCost } from "./valley";

export type HitSource = "shot" | "terrain" | "blade" | "beam";
export type HitOutcome = { terrain: boolean; scoreCost: number };

/** What one hit on the fighter does: whether it counts as terrain, and the score it takes. */
export function hitOutcome(source: HitSource, score: number, invulnerable: boolean): HitOutcome {
  const terrain = source === "terrain";
  return { terrain, scoreCost: terrain ? terrainHitCost(score, invulnerable) : 0 };
}
