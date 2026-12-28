// What follows a lost life: the ship is destroyed, and after a moment a new fighter flies up from below
// the screen, straight below the wreck (Edward, 2026-12-27). Plain timing, with no Phaser; the scene
// (src/main.ts) hides the ship, draws the new one and gives the pilot control when it arrives.

export const respawnRules = {
  /** Seconds with no fighter on screen. */
  goneSeconds: 0.5,
  /** Seconds the new fighter takes to fly up. */
  riseSeconds: 0.7,
  /** Where it starts, below the playfield, and where it arrives. */
  startY: 510,
  restY: 400,
};
export type RespawnRules = typeof respawnRules;

/** The seconds since the ship was destroyed. */
export type Respawn = { age: number };
export type RespawnView = { phase: "gone" } | { phase: "rising"; y: number } | { phase: "arrived" };

export function stepRespawn(respawn: Respawn, seconds: number) {
  respawn.age += seconds;
}

/** Where the new fighter is now. It slows as it nears its place. */
export function respawnView(respawn: Respawn, rules: RespawnRules = respawnRules): RespawnView {
  const flown = respawn.age - rules.goneSeconds;
  if (flown < 0) return { phase: "gone" };
  if (flown >= rules.riseSeconds) return { phase: "arrived" };
  const left = 1 - flown / rules.riseSeconds;
  return { phase: "rising", y: rules.restY + (rules.startY - rules.restY) * left ** 2 };
}
