// The super bomb (Edward, 2026-12-27): a button sends a wall of light up the screen from the fighter's
// nose, half the playfield wide, that strikes everything it touches once. The rules, the blast's shape
// and its picture are here, with no Phaser; the scene (src/main.ts) fires it and applies the damage,
// and src/impact.ts makes its sound.
import type { HitArea } from "./enemy-handler";
import { droneBox, droneTraces } from "./fighter-shape";
import type { FighterState } from "./fighter-state";
import { playfieldWidth } from "./resolution";

type Point = { x: number; y: number };

export const bombRules = {
  /** Bombs held at the start of a run, and the most that can be held. */
  start: 2,
  most: 3,
  /** One in this many carrier chips is a bomb chip. */
  everyDrops: 4,
  /** Dealt once to each enemy, and times this factor to the Super Warden. */
  damage: 200,
  superWardenFactor: 1.5,
  /** Half the blast's width, in playfield pixels: the whole is half the playfield. */
  halfWidth: 90,
  /** Seconds from the press until it reaches the top, stops burning, and has faded from the screen. */
  reachSeconds: 0.35,
  seconds: 0.8,
  glowSeconds: 1.4,
};
export type BombRules = typeof bombRules;

/** A blast, by the nose it was fired from and its age in seconds. It does not follow the fighter. */
export type BombBlast = Point & { age: number };

/** How a blast shakes the camera: a lost life's reach is 0.034. */
export const bombShake = { ms: 700, reach: 0.05 };
/** One white flash of the whole screen, never a strobe. */
export const bombFlashMs = 120;

/** Whether a blast still does damage and shelters the fighter. After that only its glow is left. */
export const blastBurning = (blast: BombBlast | undefined, rules: BombRules = bombRules) =>
  blast !== undefined && blast.age < rules.seconds;

/** Spends a bomb and starts a blast at the nose, or returns undefined with none held. */
export function fireBomb(run: { bombs: number }, nose: Point): BombBlast | undefined {
  if (run.bombs <= 0) return undefined;
  run.bombs--;
  return { x: nose.x, y: nose.y, age: 0 };
}

/** The blast `seconds` on, or undefined once its glow has faded. */
export function stepBlast(blast: BombBlast, seconds: number, rules: BombRules = bombRules): BombBlast | undefined {
  const age = blast.age + seconds;
  return age < rules.glowSeconds ? { ...blast, age } : undefined;
}

/** Makes the fighter safe while the blast burns, never shortening a longer safe time. */
export function shelterFighter(fighter: FighterState, rules: BombRules = bombRules): void {
  fighter.safeSeconds = Math.max(fighter.safeSeconds, rules.seconds);
}

/** The damage one blast does: `damage`, times `superWardenFactor` for the Super Warden. */
export const bombDamage = (superWarden: boolean, rules: BombRules = bombRules) =>
  rules.damage * (superWarden ? rules.superWardenFactor : 1);

/** The blast's box now, its `top` rising from the nose to 0 over `reachSeconds`. */
export function blastBox(blast: BombBlast, rules: BombRules = bombRules) {
  const reached = Math.min(1, blast.age / rules.reachSeconds);
  return {
    left: blast.x - rules.halfWidth,
    right: blast.x + rules.halfWidth,
    top: blast.y * (1 - reached),
    bottom: blast.y,
  };
}

const noArea: HitArea = { halfWidth: 0, halfHeight: 0 };
/**
 * Whether a burning blast overlaps a target's hit area on the playfield, its edges included. A target with
 * no area is a point. Fired near a side, the box runs off the playfield, where nothing is struck unseen.
 */
export function blastTouches(blast: BombBlast, at: Point, area = noArea, rules: BombRules = bombRules): boolean {
  if (!blastBurning(blast, rules)) return false;
  const box = blastBox(blast, rules);
  return (
    at.x + area.halfWidth >= Math.max(0, box.left) &&
    at.x - area.halfWidth <= Math.min(playfieldWidth, box.right) &&
    at.y + area.halfHeight >= box.top &&
    at.y - area.halfHeight <= box.bottom
  );
}

/** Whether carrier drop number `drop` (from 1) is a bomb chip: one in four, and only with no bomb left (Edward, 2026-12-30). */
export const dropsBomb = (drop: number, held: number, bombFalling: boolean, rules: BombRules = bombRules) =>
  drop % rules.everyDrops === 0 && held === 0 && !bombFalling;

/** The drawing calls the blast needs; a Phaser Graphics object has them. */
export type BombInk = {
  fillStyle(color: number, alpha: number): unknown;
  fillRect(x: number, y: number, width: number, height: number): unknown;
  fillPoints(points: Point[], close: boolean): unknown;
  fillCircle(x: number, y: number, radius: number): unknown;
  lineStyle(width: number, color: number, alpha: number): unknown;
  strokeCircle(x: number, y: number, radius: number): unknown;
  strokePoints(points: Point[], close: boolean): unknown;
};

const teal = 0x68e7e3;
const whiteHot = 0xffffff;
const paleTeal = 0xc9fffb;
/**
 * The column's layers, outer first: colour, opacity, share of its half width, and how far above the nose it
 * starts. The last is its core. The brighter layers start higher, so the streams show against the
 * teal at the column's foot.
 */
const column = [
  [teal, 0.85, 1, 0],
  [paleTeal, 0.6, 0.8, 16],
  [whiteHot, 1, 0.6, 34],
] as const;
const coreShare = 0.6;
/** The front that leads the column up: its depth, and how far past the column's sides it reaches. */
const front = { depth: 26, overhang: 10 };
/** The ring that breaks from the nose. */
const ring = { radius: 150, width: 7 };
/** The lightning down each side: the space between bends, the reach of each sine, and its layers' widths. */
const lightning = {
  spacing: 22,
  sway: 5,
  jag: 4,
  layers: [
    [7, teal, 0.35],
    [2.5, whiteHot, 1],
  ],
} as const;
/** The column's foot is rounded over this many pixels, in this many steps a side, so it grows from the fighter. */
const foot = { depth: 84, steps: 12 };
/**
 * The streams that feed the foot, one from each mount and drone: how far up the foot they join it, how far
 * past a mount that is already higher, how much they spread on the way, their half widths at the mount and at
 * their widest, their layers (colour, opacity, share of the width), and the seconds they outlast the burning.
 */
const stream = {
  join: 0.8,
  reach: 46,
  spread: 1.7,
  mostSpread: 0.7,
  from: 1.6,
  to: 7,
  steps: 10,
  layers: [
    [teal, 0.45, 1.8],
    [paleTeal, 0.7, 1],
    [whiteHot, 1, 0.5],
  ],
  fadeSeconds: 0.25,
} as const;
/** The glow at each mount: its layers' radii, colours and opacities. */
const muzzle = [
  [9, teal, 0.35],
  [4, whiteHot, 0.9],
] as const;
/** A drone lit by the blast: a dark hull with a bright edge, so it shows even against the white core. */
const litDrone = { hull: 0x07343c, edge: 0xc499ff, width: 1.2 };
const embers = { count: 22, rise: 70, radius: 2.2, color: 0xffe9b0 };
/** Turns by the golden angle spread the embers evenly without random numbers. */
const goldenAngle = 2.399963;
const share = (value: number) => value - Math.floor(value);

/**
 * How far bend `index` of a side's lightning sits from the column's edge at `age`. A fixed zigzag with
 * two slow sines (0.9 and 1.7 Hz) over it, so it drifts smoothly and never jumps (Edward, 2026-12-28).
 */
export function lightningOffset(index: number, age: number): number {
  const slow = Math.sin(2 * Math.PI * 0.9 * age + index * 1.9);
  const quick = Math.sin(2 * Math.PI * 1.7 * age + index * 4.1);
  return (index % 2 ? 1 : -1) * lightning.jag + lightning.sway * (0.6 * slow + 0.4 * quick);
}

/** The share of its full width the column has at height `y`: none at the nose, all of it once past the foot. */
export function columnShare(blast: BombBlast, y: number): number {
  const up = Math.min(1, Math.max(0, (blast.y - y) / foot.depth));
  return Math.sqrt(1 - (1 - up) ** 2);
}

/** The heights the foot is drawn at, from its lowest point up to `top`. */
function footHeights(blast: BombBlast, top: number): number[] {
  const steps = Array.from({ length: foot.steps + 1 }, (_, step) => blast.y - foot.depth * (step / foot.steps) ** 2);
  return steps.every((y) => y > top) ? steps : [...steps.filter((y) => y > top), top];
}

/** The column's outline at `halfWidth`: a rounded foot at the nose, and straight sides up to `top`. */
function columnOutline(blast: BombBlast, top: number, halfWidth: number): Point[] {
  const right = [...footHeights(blast, top), top].map((y) => ({ x: blast.x + halfWidth * columnShare(blast, y), y }));
  return [...right, ...right.map(({ x, y }) => ({ x: 2 * blast.x - x, y })).reverse()];
}

function drawLightning(ink: BombInk, blast: BombBlast, box: ReturnType<typeof blastBox>, rules: BombRules) {
  for (const [side, first] of [
    [-1, 0],
    [1, 50],
  ]) {
    const edge = (y: number) => blast.x + side * rules.halfWidth * columnShare(blast, y);
    const bends: Point[] = [];
    // It follows the rounded foot smoothly, and jags only up the straight sides.
    for (const y of footHeights(blast, box.top)) bends.push({ x: edge(y), y });
    // Bends are counted up from the foot, so each keeps its place as the column grows.
    const start = blast.y - foot.depth;
    for (let index = 1; start - index * lightning.spacing > box.top; index++)
      bends.push({
        x: edge(start) + side * lightningOffset(first + index, blast.age),
        y: start - index * lightning.spacing,
      });
    bends.push({ x: edge(box.top), y: box.top });
    for (const [width, color, alpha] of lightning.layers) {
      ink.lineStyle(width, color, alpha);
      ink.strokePoints(bends, false);
    }
  }
}

/**
 * Where a stream from `mount` joins the column: inside its foot, or a little further up for a mount already
 * past it. `narrowing` draws the joins in as the column fades to its core, from 1 to 0.
 */
function joinPoint(blast: BombBlast, mount: Point, top: number, narrowing: number, rules: BombRules): Point {
  const most = rules.halfWidth * stream.mostSpread * narrowing;
  const across = Math.max(-most, Math.min(most, (mount.x - blast.x) * stream.spread));
  const y = Math.max(top, Math.min(blast.y - foot.depth * stream.join, mount.y - stream.reach));
  return { x: blast.x + across * columnShare(blast, y), y };
}

/** One stream, leaving `mount` straight up and widening as it bends into the column. */
function drawStream(ink: BombInk, mount: Point, join: Point, alpha: number) {
  const bend = { x: mount.x, y: (mount.y + join.y) / 2 };
  const centre = Array.from({ length: stream.steps + 1 }, (_, step) => {
    const t = step / stream.steps;
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
    // The curve's own direction, so the stream keeps its width where it runs sideways.
    const dx = (1 - t) * (bend.x - mount.x) + t * (join.x - bend.x);
    const dy = (1 - t) * (bend.y - mount.y) + t * (join.y - bend.y);
    const length = Math.hypot(dx, dy) || 1;
    return {
      x: a * mount.x + b * bend.x + c * join.x,
      y: a * mount.y + b * bend.y + c * join.y,
      acrossX: -dy / length,
      acrossY: dx / length,
      // It closes to a point inside the column, so no cut end shows as the light fades.
      half: (stream.from + (stream.to - stream.from) * t ** 1.5) * Math.sqrt(1 - t ** 6) * alpha,
    };
  });
  for (const [color, opacity, width] of stream.layers) {
    const side = (sign: number) =>
      centre.map(({ x, y, acrossX, acrossY, half }) => ({
        x: x + sign * acrossX * half * width,
        y: y + sign * acrossY * half * width,
      }));
    ink.fillStyle(color, opacity * alpha);
    ink.fillPoints([...side(1), ...side(-1).reverse()], true);
  }
  for (const [radius, color, opacity] of muzzle) {
    ink.fillStyle(color, opacity * alpha);
    ink.fillCircle(mount.x, mount.y, radius);
  }
}

function drawEmbers(ink: BombInk, blast: BombBlast, faded: number, rules: BombRules) {
  for (let i = 0; i < embers.count; i++) {
    const across = Math.sin(i * goldenAngle) * rules.halfWidth * 0.9;
    const height = share(i * 0.618034) * blast.y;
    ink.fillStyle(embers.color, 0.9 * (1 - faded));
    ink.fillCircle(blast.x + across, height - embers.rise * faded, embers.radius * (1 - 0.6 * faded));
  }
}

/**
 * Draws the blast as it is now, on ink that adds its light. A stream feeds it from each of `mounts`, the
 * fighter's weapons and drones where they are now. They are only a picture: what the blast strikes is
 * `blastBox`, whatever is fitted or flying. The flash and the shake are the scene's.
 */
export function drawBombBlast(
  ink: BombInk,
  blast: BombBlast,
  mounts: readonly Point[] = [],
  rules: BombRules = bombRules,
): void {
  const box = blastBox(blast, rules);
  const streaming = Math.min(1, 1 - (blast.age - rules.seconds) / stream.fadeSeconds);
  if (streaming > 0)
    for (const mount of mounts) drawStream(ink, mount, joinPoint(blast, mount, box.top, streaming, rules), streaming);
  if (!blastBurning(blast, rules)) {
    const faded = Math.min(1, (blast.age - rules.seconds) / (rules.glowSeconds - rules.seconds));
    const halfWidth = rules.halfWidth * coreShare * (1 - faded);
    const alpha = (1 - faded) ** 1.6;
    for (const [color, opacity, width] of [
      [teal, 0.5, 1.3],
      [whiteHot, 0.8, 0.7],
    ]) {
      ink.fillStyle(color, opacity * alpha);
      ink.fillPoints(columnOutline(blast, box.top, halfWidth * width), true);
    }
    drawEmbers(ink, blast, faded, rules);
    return;
  }
  for (const [color, alpha, width, rise] of column) {
    const from = { ...blast, y: blast.y - rise };
    if (from.y <= box.top) continue;
    ink.fillStyle(color, alpha);
    ink.fillPoints(columnOutline(from, box.top, rules.halfWidth * width), true);
  }
  drawLightning(ink, blast, box, rules);
  const rising = blast.age / rules.reachSeconds;
  if (rising >= 1) return;
  const frontHalf = (rules.halfWidth + front.overhang) * columnShare(blast, box.top);
  ink.fillStyle(teal, 0.6);
  ink.fillRect(blast.x - frontHalf, box.top - front.depth / 2, 2 * frontHalf, front.depth);
  ink.fillStyle(whiteHot, 1);
  ink.fillRect(blast.x - frontHalf, box.top - front.depth / 4, 2 * frontHalf, front.depth / 2);
  ink.lineStyle(ring.width * (1 - rising), paleTeal, 1 - rising);
  ink.strokeCircle(blast.x, blast.y, ring.radius * rising);
}

/** Draws a drone over the blast it feeds, on ink that covers what is under it. */
export function drawLitDrone(
  ink: Pick<BombInk, "fillStyle" | "fillPoints" | "lineStyle" | "strokePoints">,
  drone: Point & { rotation: number },
) {
  const cos = Math.cos(drone.rotation),
    sin = Math.sin(drone.rotation);
  const outline: Point[] = [];
  const [hull] = droneTraces;
  for (let i = 0; i < hull.length; i += 2) {
    const x = hull[i] - droneBox.w / 2,
      y = hull[i + 1] - droneBox.h / 2;
    outline.push({ x: drone.x + x * cos - y * sin, y: drone.y + x * sin + y * cos });
  }
  ink.fillStyle(litDrone.hull, 1);
  ink.fillPoints(outline, true);
  ink.lineStyle(litDrone.width, litDrone.edge, 1);
  ink.strokePoints(outline, true);
}
