// The missile radar: a cone ahead of the fighter. An arc pulses out from the nose and locks what it passes over.
// Edward asked to try the pulse in place of the sweeping line on 2026-12-15 (agents/log.md).
// Chosen by Edward on the missile radar art board, 2026-12-15: A2, B2, C2, D1 + D3, E1 (agents/log.md).
// How it grows with missile level was chosen on the radar power-up art board, 2026-12-15: A2, B3, C1.
const playfieldHeight = 480;

export const radarRules = {
  /** How far the cone reaches, as a share of the playfield's height. */
  rangeShare: 0.4,
  /** The cone's full angle. */
  coneDegrees: 35,
  /** Seconds from one pulse to the next. */
  pulseSeconds: 1,
  /** Share of the pulse time the arc spends travelling out; it rests at the cone's edge for the rest. */
  pulseShare: 0.8,
  /** The cone starts at the fighter's nose, this far above its centre. */
  noseOffset: 28,
};
export type RadarRules = typeof radarRules;

/** The radar at missile levels 1 to 4: it reaches further, spreads wider and pulses faster as missiles power up. */
export const radarLevels = [
  { rangeShare: 0.4, coneDegrees: 20, pulseSeconds: 1.2 },
  { rangeShare: 0.5, coneDegrees: 30, pulseSeconds: 1 },
  { rangeShare: 0.6, coneDegrees: 40, pulseSeconds: 0.8 },
  { rangeShare: 0.7, coneDegrees: 50, pulseSeconds: 0.6 },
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

/** The pulse after `seconds` of radar time: which pulse it is, and how far out its arc has travelled. */
export function radarPulse(seconds: number, rules: RadarRules = radarRules) {
  const pulses = Math.max(0, seconds) / rules.pulseSeconds;
  const travel = rules.pulseShare * rules.pulseSeconds;
  const travelled = travel > 0 ? Math.min(1, ((pulses % 1) * rules.pulseSeconds) / travel) : 1;
  return { index: Math.floor(pulses), travelled, radius: radarRange(rules) * travelled };
}

/**
 * The stretches of distance from the nose the arc covered between two moments. Within one pulse that is a single
 * stretch. Across a pulse boundary it is the old pulse's run out to the rim and the new pulse's run from the nose,
 * and a span longer than a whole pulse covers everything.
 */
export function radarPulseSpan(fromSeconds: number, toSeconds: number, rules: RadarRules = radarRules) {
  const before = radarPulse(fromSeconds, rules),
    after = radarPulse(toSeconds, rules),
    range = radarRange(rules);
  if (after.index === before.index) return [{ near: before.radius, far: after.radius }];
  if (after.index > before.index + 1) return [{ near: 0, far: range }];
  return [
    { near: before.radius, far: range },
    { near: 0, far: after.radius },
  ];
}

/** Whether the arc, moving out from `near` to `far`, passed over a target inside the cone. */
export function radarReaches(
  nose: Point,
  target: Point,
  radius: number,
  near: number,
  far: number,
  rules: RadarRules = radarRules,
) {
  const dx = target.x - nose.x,
    dy = nose.y - target.y,
    distance = Math.hypot(dx, dy);
  if (distance - radius > radarRange(rules)) return false;
  // A target sitting on the nose spans every bearing.
  const spread = distance > radius ? Math.asin(radius / distance) : Math.PI;
  if (Math.abs(Math.atan2(dx, dy)) > radarHalfAngle(rules) + spread) return false;
  return distance - radius <= far && distance + radius >= near;
}

/** The target for each missile of a volley: the locks in turn, so a volley is shared among them. */
export function splitVolley<T>(missiles: number, locks: readonly T[]): (T | undefined)[] {
  return Array.from({ length: missiles }, (_, i) => (locks.length ? locks[i % locks.length] : undefined));
}
