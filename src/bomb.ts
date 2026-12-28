// The super bomb (Edward, 2026-12-27): a button sends a wall of light up the screen from the fighter's
// nose, half the playfield wide, that strikes everything it touches once. The rules, the blast's shape
// and its picture are here, with no Phaser; the scene (src/main.ts) fires it and applies the damage,
// and src/impact.ts makes its sound.
import type { HitArea } from "./enemy-handler";
import type { FighterState } from "./fighter-state";
import { playfieldWidth } from "./resolution";

type Point = { x: number; y: number };

export const bombRules = {
  /** Bombs held at the start of a run, and the most that can be held. */
  start: 1,
  most: 3,
  /** One in this many carrier chips is a bomb chip. */
  everyDrops: 4,
  /** Dealt once to each enemy, and times this factor to the Super Warden. */
  damage: 75,
  superWardenFactor: 2,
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

/** Whether carrier drop number `drop` (from 1) is a bomb chip. */
export const dropsBomb = (drop: number, held: number, bombFalling: boolean, rules: BombRules = bombRules) =>
  drop % rules.everyDrops === 0 && held < rules.most && !bombFalling;

/** The drawing calls the blast needs; a Phaser Graphics object has them. */
export type BombInk = {
  fillStyle(color: number, alpha: number): unknown;
  fillRect(x: number, y: number, width: number, height: number): unknown;
  fillCircle(x: number, y: number, radius: number): unknown;
  lineStyle(width: number, color: number, alpha: number): unknown;
  strokeCircle(x: number, y: number, radius: number): unknown;
  strokePoints(points: Point[], close: boolean): unknown;
};

const teal = 0x68e7e3;
const whiteHot = 0xffffff;
const paleTeal = 0xc9fffb;
/** The column's layers, outer first: colour, opacity and share of its half width. The last is its core. */
const column = [
  [teal, 0.85, 1],
  [paleTeal, 0.6, 0.8],
  [whiteHot, 1, 0.6],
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

function drawLightning(ink: BombInk, box: ReturnType<typeof blastBox>, age: number) {
  for (const [edge, side, first] of [
    [box.left, -1, 0],
    [box.right, 1, 50],
  ]) {
    const bends: Point[] = [];
    // Bends are counted up from the nose, so each keeps its place as the column grows.
    for (let index = 0; box.bottom - index * lightning.spacing > box.top; index++)
      bends.push({
        x: edge + side * lightningOffset(first + index, age),
        y: box.bottom - index * lightning.spacing,
      });
    bends.push({ x: edge, y: box.top });
    for (const [width, color, alpha] of lightning.layers) {
      ink.lineStyle(width, color, alpha);
      ink.strokePoints(bends, false);
    }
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

/** Draws the blast as it is now, on ink that adds its light. The flash and the shake are the scene's. */
export function drawBombBlast(ink: BombInk, blast: BombBlast, rules: BombRules = bombRules): void {
  const box = blastBox(blast, rules);
  const height = box.bottom - box.top;
  if (!blastBurning(blast, rules)) {
    const faded = Math.min(1, (blast.age - rules.seconds) / (rules.glowSeconds - rules.seconds));
    const halfWidth = rules.halfWidth * coreShare * (1 - faded);
    const alpha = (1 - faded) ** 1.6;
    for (const [color, opacity, width] of [
      [teal, 0.5, 1.3],
      [whiteHot, 0.8, 0.7],
    ]) {
      ink.fillStyle(color, opacity * alpha);
      ink.fillRect(blast.x - halfWidth * width, box.top, 2 * halfWidth * width, height);
    }
    drawEmbers(ink, blast, faded, rules);
    return;
  }
  for (const [color, alpha, width] of column) {
    ink.fillStyle(color, alpha);
    ink.fillRect(blast.x - rules.halfWidth * width, box.top, 2 * rules.halfWidth * width, height);
  }
  drawLightning(ink, box, blast.age);
  const rising = blast.age / rules.reachSeconds;
  if (rising >= 1) return;
  const frontHalf = rules.halfWidth + front.overhang;
  ink.fillStyle(teal, 0.6);
  ink.fillRect(blast.x - frontHalf, box.top - front.depth / 2, 2 * frontHalf, front.depth);
  ink.fillStyle(whiteHot, 1);
  ink.fillRect(blast.x - frontHalf, box.top - front.depth / 4, 2 * frontHalf, front.depth / 2);
  ink.lineStyle(ring.width * (1 - rising), paleTeal, 1 - rising);
  ink.strokeCircle(blast.x, blast.y, ring.radius * rising);
}
