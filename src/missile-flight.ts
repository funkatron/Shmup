// The fighter's homing missiles: every number that shapes a volley, and the rules that use them.
// Two modes: a missile with a lock homes on it; one without fans out, then straightens to fly ahead.
// The game flies `missileRules`; the weapons tool (tools/weapons) flies an edited copy of it.
export type MissileRules = {
  /** Seconds between volleys while the trigger is held. */
  cooldownSeconds: number;
  /** Missiles in a volley at weapon levels 1 to 4. */
  volleyCounts: [number, number, number, number];
  /** Angle between the outermost missiles of the largest volley; smaller volleys fire its inner layers. */
  spreadDegrees: number;
  /** Pixels between neighbouring missile rails under each wing. */
  railSpacing: number;
  /** Seconds a missile rides the fighter with its motor lit before it leaves. */
  ignitionSeconds: number;
  /** Cruise speed in playfield pixels per second. */
  speed: number;
  /** Share of the cruise speed a missile leaves the rail with. */
  launchSpeedShare: number;
  /** Seconds from leaving the rail to reaching cruise speed. */
  accelerationSeconds: number;
  /** Seconds a missile flies straight before it starts to turn toward its target. */
  homingDelaySeconds: number;
  turnDegreesPerSecond: number;
  /** Whether volleys fire by themselves, at the usual rate, while the radar holds a lock. */
  fireOnLock: boolean;
  /** Seconds a missile without a lock flies its fan heading before it starts to straighten. */
  straightenDelaySeconds: number;
  /** How fast a missile without a lock turns back to straight ahead. */
  straightenDegreesPerSecond: number;
  /** Seconds from launch, ignition included, until a missile that hit nothing burns out. */
  lifetimeSeconds: number;
  damage: number;
  trailSeconds: number;
  /** Length of the steady exhaust plume in playfield pixels. */
  plumeLength: number;
  /** How much larger the plume is at its peak, as the missile leaves the rail: 1.5 is 150% larger. */
  ignitionBoost: number;
  /** Seconds after leaving the rail for the plume to settle to its steady length. */
  boostFadeSeconds: number;
};

// Values from Edward's weapons tool run on build d99a2ed and his Tune run on 6c6275f (agents/log.md, 2026-12-15 and 2026-12-30).
export const missileRules: MissileRules = {
  cooldownSeconds: 1,
  volleyCounts: [2, 4, 6, 8],
  spreadDegrees: 140,
  // It was 5: eight missiles need the room, or the outermost hangs past the wingtip.
  railSpacing: 4,
  ignitionSeconds: 0.2,
  speed: 800,
  launchSpeedShare: 0.4,
  accelerationSeconds: 0.5,
  homingDelaySeconds: 0.1,
  turnDegreesPerSecond: 360,
  // Edward asked to try volleys that fire themselves once a lock is acquired (2026-12-15); Y still fires.
  fireOnLock: true,
  // Unlocked missiles straighten: a starting value for Edward to tune in the weapons tool (2026-12-15).
  straightenDelaySeconds: 0.25,
  straightenDegreesPerSecond: 100,
  lifetimeSeconds: 3.01,
  damage: 4,
  trailSeconds: 0.6,
  plumeLength: 16,
  ignitionBoost: 1,
  boostFadeSeconds: 0.5,
};

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** The wing rails: where the innermost one sits, and how far the wing's sweep drops each rail further out. */
export const wingRails = {
  /** The innermost rail's distance to either side of the fighter's centre. */
  inner: 13,
  /** The innermost rail's distance below the fighter's centre. */
  drop: 1,
  /** Pixels a rail sits further back for each pixel further out, following the leading edge. */
  sweep: 0.9,
};

/**
 * Where each missile of a volley sits under the wings and which way it leaves; heading 0 is straight up.
 * Missiles fill the rails from the inside out, so the middle of the fan leaves from nearest the body.
 * A lone or middle missile has no side of its own and takes `side` (1 right, -1 left).
 */
export function missileVolley(level: number, rules: MissileRules = missileRules, side: 1 | -1 = 1) {
  const counts = rules.volleyCounts;
  const count = counts[Math.min(counts.length, Math.max(1, Math.round(level))) - 1];
  // Neighbouring missiles are always this far apart, so each level adds an outer layer to the fan
  // (Edward, 2026-12-15): the largest volley spans the whole spread, smaller ones its middle.
  const largest = Math.max(...counts);
  const step = largest > 1 ? toRadians(rules.spreadDegrees) / (largest - 1) : 0;
  return Array.from({ length: count }, (_, i) => {
    const slot = i - (count - 1) / 2;
    const rail = Math.floor(Math.abs(slot)) * rules.railSpacing;
    return {
      rail: { x: (Math.sign(slot) || side) * (wingRails.inner + rail), y: wingRails.drop + rail * wingRails.sweep },
      heading: slot * step,
    };
  });
}

/** Speed once a missile has left the rail; `flightSeconds` counts from the end of ignition. */
export function missileSpeed(flightSeconds: number, rules: MissileRules = missileRules) {
  const share = rules.launchSpeedShare;
  const reached = rules.accelerationSeconds > 0 ? Math.min(1, flightSeconds / rules.accelerationSeconds) : 1;
  return rules.speed * (share + (1 - share) * reached);
}

/** The heading from one point to another, in the game's convention: 0 is up, positive is clockwise. */
export function missileBearing(from: { x: number; y: number }, to: { x: number; y: number }) {
  return Math.atan2(to.x - from.x, from.y - to.y);
}

/** A missile's heading after turning toward `bearing` for `seconds`, limited by its turn rate. */
export function missileTurn(rotation: number, bearing: number, seconds: number, rules: MissileRules = missileRules) {
  const difference = Math.atan2(Math.sin(bearing - rotation), Math.cos(bearing - rotation));
  const limit = toRadians(rules.turnDegreesPerSecond) * seconds;
  return rotation + Math.min(limit, Math.max(-limit, difference));
}

/**
 * A heading for a missile with no lock: it keeps its fan heading for the straighten delay, then turns
 * back to straight ahead at the straighten rate. `flightSeconds` counts from the end of ignition.
 */
export function missileStraighten(
  rotation: number,
  flightSeconds: number,
  seconds: number,
  rules: MissileRules = missileRules,
) {
  if (flightSeconds < rules.straightenDelaySeconds) return rotation;
  return missileTurn(rotation, 0, seconds, { ...rules, turnDegreesPerSecond: rules.straightenDegreesPerSecond });
}

/** Plume size as a multiple of the steady plume; `age` counts from launch, ignition included. */
export function missileExhaustPower(age: number, rules: MissileRules = missileRules) {
  if (age < rules.ignitionSeconds)
    return 1 + (rules.ignitionSeconds > 0 ? (rules.ignitionBoost * age) / rules.ignitionSeconds : 0);
  if (rules.boostFadeSeconds <= 0) return 1;
  return 1 + rules.ignitionBoost * Math.max(0, 1 - (age - rules.ignitionSeconds) / rules.boostFadeSeconds);
}

/** A missile's launch: its age, its rail from the fighter's centre, and the heading it leaves on. */
export type MissileLaunch = { age: number; rail: { x: number; y: number }; heading: number };

/**
 * Flies one missile for one step. It rides its rail on the fighter while its motor lights, then leaves on its
 * heading, and homes on what `aim` gives or, with nothing to aim at, straightens. `aim` is asked only once the
 * missile has left. Returns whether it has.
 */
export function flyMissile(
  shot: { x: number; y: number; rotation: number },
  missile: MissileLaunch,
  ship: { x: number; y: number },
  seconds: number,
  aim: () => { x: number; y: number } | undefined = () => undefined,
) {
  missile.age += seconds;
  const flightAge = missile.age - missileRules.ignitionSeconds;
  const riding = missile.age < missileRules.ignitionSeconds;
  if (riding || flightAge <= seconds) {
    shot.x = ship.x + missile.rail.x;
    shot.y = ship.y + missile.rail.y;
    shot.rotation = riding ? 0 : missile.heading;
  }
  if (riding) return false;
  const target = aim();
  if (!target) shot.rotation = missileStraighten(shot.rotation, flightAge, seconds);
  else if (flightAge >= missileRules.homingDelaySeconds)
    shot.rotation = missileTurn(shot.rotation, missileBearing(shot, target), seconds);
  const travel = missileSpeed(flightAge) * seconds;
  shot.x += Math.sin(shot.rotation) * travel;
  shot.y -= Math.cos(shot.rotation) * travel;
  return true;
}
