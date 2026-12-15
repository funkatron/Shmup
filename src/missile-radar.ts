// The missile radar: a cone ahead of the fighter, swept by a line that locks what it crosses.
// Chosen by Edward on the missile radar art board, 2026-12-15: A2, B2, C2, D1 + D3, E1 (agents/log.md).
// How it grows with missile level was chosen on the radar power-up art board, 2026-12-15: A2, B3, C1.
const playfieldHeight = 480;

export const radarRules = {
  /** How far the cone reaches, as a share of the playfield's height. */
  rangeShare: 0.4,
  /** The cone's full angle. */
  coneDegrees: 35,
  /** Seconds for the line to cross the cone once. */
  passSeconds: 1,
  /** The cone starts at the fighter's nose, this far above its centre. */
  noseOffset: 12,
};
export type RadarRules = typeof radarRules;

/** The radar at missile levels 1 to 4: it reaches further, spreads wider and sweeps faster as missiles power up. */
export const radarLevels = [
  { rangeShare: 0.4, coneDegrees: 20, passSeconds: 1.2 },
  { rangeShare: 0.5, coneDegrees: 30, passSeconds: 1 },
  { rangeShare: 0.6, coneDegrees: 40, passSeconds: 0.8 },
  { rangeShare: 0.7, coneDegrees: 50, passSeconds: 0.6 },
] as const;

/** The radar rules for a missile level, held to the levels the table covers. */
export function radarForLevel(level: number, rules: RadarRules = radarRules): RadarRules {
  const index = Math.min(radarLevels.length, Math.max(1, Math.floor(level) || 1)) - 1;
  return { ...rules, ...radarLevels[index] };
}

type Point = { x: number; y: number };

export const radarRange = (rules: RadarRules = radarRules) => playfieldHeight * rules.rangeShare;
export const radarHalfAngle = (rules: RadarRules = radarRules) => (rules.coneDegrees * Math.PI) / 360;
export const radarNose = (ship: Point, rules: RadarRules = radarRules) => ({ x: ship.x, y: ship.y - rules.noseOffset });

/** Where the line is after `seconds` of sweeping: its angle (0 is straight ahead), direction and pass age. */
export function radarSweep(seconds: number, rules: RadarRules = radarRules) {
  const half = radarHalfAngle(rules);
  const passes = Math.max(0, seconds) / rules.passSeconds;
  const withinPass = passes % 1;
  const rightward = Math.floor(passes) % 2 === 0;
  return {
    angle: half * (rightward ? 2 * withinPass - 1 : 1 - 2 * withinPass),
    direction: rightward ? 1 : -1,
    /** Seconds since the line last left an edge; the pulse is timed to it. */
    passSeconds: withinPass * rules.passSeconds,
  };
}

/** A target's bearing from the nose and the angle it spans to either side, or nothing when out of range. */
function radarBearing(nose: Point, target: Point, radius: number, rules: RadarRules) {
  const dx = target.x - nose.x,
    dy = nose.y - target.y,
    distance = Math.hypot(dx, dy);
  if (distance - radius > radarRange(rules)) return undefined;
  // A target sitting on the nose spans every bearing.
  const spread = distance > radius ? Math.asin(radius / distance) : Math.PI;
  return { bearing: Math.atan2(dx, dy), spread };
}

/** Whether the line, moving from angle `from` to angle `to`, passed over a target inside the cone. */
export function radarCrosses(
  nose: Point,
  target: Point,
  radius: number,
  from: number,
  to: number,
  rules: RadarRules = radarRules,
) {
  const seen = radarBearing(nose, target, radius, rules);
  if (!seen || Math.abs(seen.bearing) > radarHalfAngle(rules) + seen.spread) return false;
  return seen.bearing + seen.spread >= Math.min(from, to) && seen.bearing - seen.spread <= Math.max(from, to);
}

/** The target for each missile of a volley: the locks in turn, so a volley is shared among them. */
export function splitVolley<T>(missiles: number, locks: readonly T[]): (T | undefined)[] {
  return Array.from({ length: missiles }, (_, i) => (locks.length ? locks[i % locks.length] : undefined));
}
