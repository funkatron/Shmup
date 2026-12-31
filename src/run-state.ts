// One run: the score, whether it still counts, the flight's counters and the fighter's weapons. Plain
// records with no Phaser, page, storage or audio, so a run can outlive the scene that flies it.
import { bombRules } from "./bomb";
import { newFighter, type FighterState } from "./fighter-state";
import { mostLivesForHighScore, scoreCounts, stillCounts } from "./high-score";
import { extendsWon, survivalRules } from "./survival";

/** The counters behind the debrief. The scene and its handlers add to them in place. */
export const newFlightStats = () => ({
  fired: 0,
  hits: 0,
  kills: 0,
  wardens: 0,
  chips: 0,
  hitsTaken: 0,
  terrainHits: 0,
  /** Hits taken under each stage title the display showed: a district's name, or the Super Warden's. */
  hitsByDistrict: {} as Record<string, number>,
  killsByClass: {} as Record<string, number>,
  cannon: { fired: 0, hits: 0 },
  missiles: { fired: 0, hits: 0 },
  beams: { fired: 0, hits: 0 },
});
export type FlightStats = ReturnType<typeof newFlightStats>;

export type RunState = {
  score: number;
  /** Whether this run can still set the high score. */
  scoreCounted: boolean;
  stats: FlightStats;
  fighter: FighterState;
  /** Lives left, the one being flown included. */
  lives: number;
  /** The score that wins the next extra life. */
  nextExtend: number;
  /** Chips collected past the reserve cap since the last life was lost; each raises the next one's bonus. */
  surplusChips: number;
  /** Super bombs held. Losing a ship keeps them. */
  bombs: number;
  /** Chips the carriers have dropped; every fourth is a bomb if none is held (src/bomb.ts). */
  carrierDrops: number;
  /** How many times the run has been continued after its last life. */
  continuesUsed: number;
  /** Drones flying when the run was lost, for a continue to bring back. */
  drones: number;
};

export const newRun = (): RunState => ({
  score: 0,
  scoreCounted: survivalRules.lives <= mostLivesForHighScore,
  stats: newFlightStats(),
  fighter: newFighter(),
  lives: survivalRules.lives,
  nextExtend: survivalRules.extendAt,
  surplusChips: 0,
  bombs: bombRules.start,
  carrierDrops: 0,
  continuesUsed: 0,
  drones: 0,
});

/** Adds points and, once any are scored in the demo or while invulnerable, stops the run counting for good. */
export function addPoints(run: RunState, points: number, flight: { demo: boolean; invulnerable: boolean }) {
  run.score += points;
  run.scoreCounted = stillCounts(run.scoreCounted, flight);
}

/**
 * Gives the run the extra lives its score has won, and returns how many. A continued run wins them as any
 * other does; the demo and an invulnerable flight, with no lives at stake, win none.
 */
export function winLives(run: RunState, flight: { demo: boolean; invulnerable: boolean }) {
  if (!scoreCounts(flight)) return 0;
  const won = extendsWon(run);
  run.lives += won;
  return won;
}
