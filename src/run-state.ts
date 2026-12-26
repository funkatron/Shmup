// One run: the score, whether it still counts, the flight's counters and the fighter's weapons. Plain
// records with no Phaser, page, storage or audio, so a run can outlive the scene that flies it.
import { newFighter, type FighterState } from "./fighter-state";
import { stillCounts } from "./high-score";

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
};

export const newRun = (): RunState => ({
  score: 0,
  scoreCounted: true,
  stats: newFlightStats(),
  fighter: newFighter(),
});

/** Adds points and, once any are scored in the demo or while invulnerable, stops the run counting for good. */
export function addPoints(run: RunState, points: number, flight: { demo: boolean; invulnerable: boolean }) {
  run.score += points;
  run.scoreCounted = stillCounts(run.scoreCounted, flight);
}
