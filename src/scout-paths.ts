// The ways a scout flight moves, beyond the plain crossing in src/scout.ts. Edward, 2026-12-29: scouts "should
// vary movement more and become more complex in their formations ... Take some inspiration from galaga and
// Gyruss". So a flight may swoop through a loop, dip in an arch, spiral in to circle as a ring and spiral out
// again (Gyruss), or fly in to take station in rows and then dive at the fighter one by one (Galaga).
//
// Every path is drawn for a flight entering from the left; the scout handler flips it for one from the right.
// Nothing here has state: where a scout is depends only on how long ago it entered.
import type { ScoutSkin } from "./hull-art";

export type ScoutPath = "cross" | "arch" | "loop" | "spiral" | "station";
type Point = { x: number; y: number };

/** The skin a flight on `path` wears (src/hull-art.ts): its colour says how it will move. */
export const scoutSkin = (path: ScoutPath = "cross"): ScoutSkin =>
  path === "station" ? "scout-diver" : path === "spiral" ? "scout-ring" : "scout";

/** A scout's place in its flight: `index` of `count`, entering `lag` seconds after the first and the last of them `last` seconds after, in `row` of a station. */
export type ScoutSlot = { index: number; count: number; lag: number; row: number; last: number };

export type ScoutPlace = Point & {
  /** The way its nose points, in radians; undefined while it should keep the heading it has. */
  heading?: number;
  /** Its size as a share of full size: a spiral comes in from the distance. */
  scale: number;
  /** Off the screen for good. */
  done: boolean;
};

const fieldWidth = 360;
const cubic = (a: Point, b: Point, c: Point, d: Point, t: number): Point => {
  const u = 1 - t;
  const mix = (p: number, q: number, r: number, s: number) =>
    u * u * u * p + 3 * u * u * t * q + 3 * u * t * t * r + t * t * t * s;
  return { x: mix(a.x, b.x, c.x, d.x), y: mix(a.y, b.y, c.y, d.y) };
};
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The arch: in over the top at one side, down in a deep dip, out over the top at the other. */
export const archRules = { seconds: 3.4, depth: 285 };
function arch(age: number): Point | undefined {
  const u = age / archRules.seconds;
  if (u > 1) return undefined;
  return { x: 24 + 312 * u, y: -24 + archRules.depth * Math.sin(Math.PI * u) };
}

/** The loop: across the upper screen, diving through one full loop on the way. */
export const loopRules = { seconds: 3.6, radius: 75, top: 96 };
function loop(age: number): Point | undefined {
  const u = age / loopRules.seconds;
  if (u > 1) return undefined;
  const turn = 2 * Math.PI * u;
  return {
    x: -20 + (fieldWidth + 40) * u + loopRules.radius * Math.sin(turn),
    y: loopRules.top + loopRules.radius * (1 - Math.cos(turn)),
  };
}

/** The spiral: in from far out, round the ring, and out again. */
export const spiralRules = {
  centre: { x: 180, y: 150 },
  far: 400,
  ring: 72,
  /** Seconds spiralling in, circling, and spiralling out. */
  inward: 2.6,
  circling: 3.2,
  outward: 2,
  /** Radians a second round the ring. */
  rate: 2.4,
  /** Where it leaves, as an angle from the centre: almost straight up. With the times above it comes in over the top. */
  leaves: -1.4,
  /** How small it is drawn far out. */
  farScale: 0.55,
};
export const spiralSeconds = spiralRules.inward + spiralRules.circling + spiralRules.outward;
function spiral(age: number): (Point & { scale: number }) | undefined {
  const { centre, far, ring, inward, circling, outward, rate, leaves, farScale } = spiralRules;
  if (age > spiralSeconds) return undefined;
  // The turn speeds up evenly on the way in and slows evenly on the way out, so it joins the ring's own rate.
  const turnedIn = (rate * inward) / 2;
  const turnedOut = (rate * outward) / 2;
  const start = leaves - turnedOut - rate * circling - turnedIn;
  let radius: number, angle: number;
  if (age < inward) {
    const u = age / inward;
    radius = far + (ring - far) * smooth(u);
    angle = start + turnedIn * u * u;
  } else if (age < inward + circling) {
    radius = ring;
    angle = start + turnedIn + rate * (age - inward);
  } else {
    const u = (age - inward - circling) / outward;
    radius = ring + (far - ring) * smooth(u);
    angle = leaves - turnedOut * (1 - u) * (1 - u);
  }
  return {
    x: centre.x + radius * Math.cos(angle),
    y: centre.y + radius * Math.sin(angle),
    scale: farScale + (1 - farScale) * Math.min(1, (far - radius) / (far - ring)),
  };
}

/** The station: fly in, hold a place in the rows, then dive at the fighter. */
export const stationRules = {
  /** Seconds from entering to reaching its place. */
  arrive: 2.4,
  /** Seconds the whole flight holds before the first dives, and between one dive and the next. */
  hold: 1.1,
  between: 0.6,
  /** Seconds a dive takes. */
  dive: 1.9,
  /** The rows: where the first is, and how far apart places and rows are. */
  top: 62,
  across: 34,
  down: 30,
  /** How far the rows sway to each side, and how fast. */
  sway: 14,
  swayRate: 1.5,
};
/** When, in seconds after its own entry, a scout leaves its place to dive. */
export const stationDiveTime = ({ index, lag, row, last }: ScoutSlot) =>
  last + stationRules.arrive + stationRules.hold - lag + (index + row * 0.5) * stationRules.between;
export const stationSeconds = (slot: ScoutSlot) => stationDiveTime(slot) + stationRules.dive;
function stationPlace(slot: ScoutSlot, flightTime: number): Point {
  const { top, across, down, sway, swayRate } = stationRules;
  return {
    x: fieldWidth / 2 + (slot.index - (slot.count - 1) / 2) * across + sway * Math.sin(swayRate * flightTime),
    y: top + slot.row * down,
  };
}
function station(age: number, slot: ScoutSlot, target: number): (Point & { holds: boolean }) | undefined {
  const { arrive, dive } = stationRules;
  const flightTime = age + slot.lag;
  const dives = stationDiveTime(slot);
  if (age > dives + dive) return undefined;
  if (age < arrive) {
    // In from the upper left, down across the screen and back up into its place.
    const place = stationPlace(slot, arrive + slot.lag);
    const turn = { x: 110, y: 250 };
    const half = arrive * 0.55;
    const point =
      age < half
        ? cubic({ x: -24, y: 40 }, { x: 260, y: 120 }, { x: 250, y: 330 }, turn, age / half)
        : cubic(turn, { x: 40, y: 210 }, { x: place.x - 30, y: place.y + 90 }, place, (age - half) / (arrive - half));
    return { ...point, holds: false };
  }
  if (age < dives) return { ...stationPlace(slot, flightTime), holds: true };
  // Out and up a little, then down at where the fighter was as it left, and off the foot of the screen.
  const from = stationPlace(slot, dives + slot.lag);
  const side = from.x < target ? -1 : 1;
  const point = cubic(
    from,
    { x: from.x + side * 56, y: from.y - 46 },
    { x: target + side * 70, y: 290 },
    { x: target, y: 530 },
    (age - dives) / dive,
  );
  return { ...point, holds: false };
}

/** How long a scout on `path` is in the air, in seconds after its own entry. */
export function scoutPathSeconds(path: Exclude<ScoutPath, "cross">, slot: ScoutSlot) {
  if (path === "arch") return archRules.seconds;
  if (path === "loop") return loopRules.seconds;
  if (path === "spiral") return spiralSeconds;
  return stationSeconds(slot);
}

type PathPoint = Point & { scale?: number; holds?: boolean };
function pathPoint(
  path: Exclude<ScoutPath, "cross">,
  age: number,
  slot: ScoutSlot,
  target: number,
): PathPoint | undefined {
  if (path === "arch") return arch(age);
  if (path === "loop") return loop(age);
  if (path === "spiral") return spiral(age);
  return station(age, slot, target);
}

/**
 * Where a scout on `path` is `age` seconds after it entered from the left. `target` is where a station's dive
 * is aimed across the screen. Its heading follows its flight, but a scout holding station points down the screen.
 */
export function scoutPathPlace(
  path: Exclude<ScoutPath, "cross">,
  age: number,
  slot: ScoutSlot,
  target = fieldWidth / 2,
): ScoutPlace {
  const here = pathPoint(path, age, slot, target);
  if (!here) return { x: 0, y: -100, scale: 1, done: true };
  const step = 1 / 120;
  const next = pathPoint(path, age + step, slot, target) ?? here;
  const before = pathPoint(path, Math.max(0, age - step), slot, target) ?? here;
  const still = next.x === before.x && next.y === before.y;
  return {
    x: here.x,
    y: here.y,
    heading: here.holds ? Math.PI / 2 : still ? undefined : Math.atan2(next.y - before.y, next.x - before.x),
    scale: here.scale ?? 1,
    done: false,
  };
}
