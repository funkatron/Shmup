// The drone wing: where each drone flies in each formation, and how it moves and turns toward that
// place each frame. Which enemy a drone has picked, its hits and its damage are kept by the wing
// (src/drones/drone-wing-state.ts); the formations' pictograms are in src/formation-hud.ts.
import { fighterTail, trailingSamples } from "./fighter-shape";
import { droneRules, type DroneRules } from "./drone-fire";
import { deltaSlots, type FormationName } from "./formation-hud";
import { playfieldHeight, playfieldWidth } from "./resolution";

type Point = { x: number; y: number };
/** Where a drone wants to be, and the heading it wants, in radians clockwise from straight up. */
export type DroneSlot = Point & { angle: number };
/** A drone as it flies: position and heading. */
export type DronePose = Point & { rotation: number };

export const droneOrbit = {
  /** How far ahead of the fighter the Ahead row flies. */
  ahead: 44,
  /** Radius of the Roll orbit. */
  roll: 46,
  /** Distance of the Spread fan from the fighter. */
  spread: 44,
};
/** Sideways gap between drones in the Ahead row, and between drones sharing a target in Free. */
const aheadGap = 18;
const freeGap = 16;
/** How far below its target a Free drone sits. */
const freeBelow = 44;
/** Gap between drones when Trailing has no flight history yet. */
const trailingGap = 12;
/** The Spread fan's headings, in eighths of a turn, for up to four drones. */
const spreadEighths = [-1, 1, -3, 3];
/** Drones keep this far inside the playfield's edges. */
const edgeMargin = 5;
/** Flight speeds in pixels per second: slower while hunting in Free. */
const freeSpeed = 90;
const wingSpeed = 232.5;
/** Turning speed in radians per second. */
const turnRate = Math.PI;

/**
 * Where drone `index` of `count` wants to be in `mode`. `history` is the fighter's recent positions,
 * newest first; `orbit` is the Roll orbit's angle; `target` is the drone's picked enemy, if any.
 */
export function droneSlot(
  mode: FormationName,
  index: number,
  count: number,
  ship: Point,
  history: readonly Point[],
  orbit: number,
  target: Point | undefined,
): DroneSlot {
  const lane = index - (count - 1) / 2;
  if (mode === "Free" && target) return { x: target.x + lane * freeGap, y: target.y + freeBelow, angle: 0 };
  if (mode === "Defensive") {
    const slot = deltaSlots(count)[index];
    return { x: ship.x + slot.x, y: ship.y + slot.y, angle: 0 };
  }
  if (mode === "Trailing") {
    const p = history[Math.min(history.length - 1, (index + 1) * trailingSamples)];
    return { x: p?.x ?? ship.x, y: p?.y ?? ship.y + fighterTail + (index + 1) * trailingGap, angle: 0 };
  }
  if (mode === "Roll") {
    const angle = orbit + (index * 2 * Math.PI) / count;
    return { x: ship.x + Math.sin(angle) * droneOrbit.roll, y: ship.y - Math.cos(angle) * droneOrbit.roll, angle };
  }
  if (mode === "Spread") {
    const angle = (spreadEighths[index] * Math.PI) / 4;
    return {
      x: ship.x + droneOrbit.spread * Math.sin(angle),
      y: ship.y - droneOrbit.spread * Math.cos(angle),
      angle,
    };
  }
  return { x: ship.x + lane * aheadGap, y: ship.y - droneOrbit.ahead, angle: 0 };
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
/** `angle` brought into -π to π, as Phaser's Angle.Wrap does. */
const wrapAngle = (angle: number) => {
  const range = 2 * Math.PI;
  return -Math.PI + ((((angle + Math.PI) % range) + range) % range);
};

/**
 * One frame of flight toward `slot`, kept inside the playfield: the drone moves at its formation's
 * speed and turns at most `turnRate` (faster in Defensive), toward `target` when it has one, else
 * toward the slot's heading.
 */
export function steerDrone(
  drone: DronePose,
  slot: DroneSlot,
  target: Point | undefined,
  mode: FormationName,
  seconds: number,
  rules: DroneRules = droneRules,
): DronePose {
  const rate = mode === "Defensive" ? turnRate * rules.guardTurnScale : turnRate;
  const dx = clamp(slot.x, edgeMargin, playfieldWidth - edgeMargin) - drone.x,
    dy = clamp(slot.y, edgeMargin, playfieldHeight - edgeMargin) - drone.y;
  const step = Math.min(1, (seconds * (mode === "Free" ? freeSpeed : wingSpeed)) / (Math.hypot(dx, dy) || 1));
  const x = drone.x + dx * step,
    y = drone.y + dy * step;
  const angle = target ? Math.atan2(target.x - x, y - target.y) : slot.angle;
  const turn = wrapAngle(angle - drone.rotation);
  return { x, y, rotation: drone.rotation + clamp(turn, -rate * seconds, rate * seconds) };
}

/** One frame of a ram: the drone dashes straight at `shot` at the ram speed, nose first. */
export function ramDrone(drone: Point, shot: Point, seconds: number, rules: DroneRules = droneRules): DronePose {
  const dx = shot.x - drone.x,
    dy = shot.y - drone.y;
  const step = Math.min(1, (seconds * rules.ramSpeed) / (Math.hypot(dx, dy) || 1));
  return { x: drone.x + dx * step, y: drone.y + dy * step, rotation: Math.atan2(dx, -dy) };
}

/** Vertical reach of a drone's contact with an enemy, and the extra sideways reach beyond its half width. */
const contactHeight = 13;
const contactSlack = 3;

/** Whether a drone at `drone` touches an enemy at `actor` that is `halfWidth` wide to each side. */
export function droneTouches(drone: Point, actor: Point, halfWidth: number) {
  return Math.abs(drone.x - actor.x) <= halfWidth + contactSlack && Math.abs(drone.y - actor.y) <= contactHeight;
}
