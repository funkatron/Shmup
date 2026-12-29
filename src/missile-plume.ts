// Missile exhaust as drawn: the fighter's missiles' flame, which grows with the motor's power, and
// an enemy missile's flame and fading smoke trail. Both flicker with the clock. The game moves the
// missiles and supplies the clock (src/main.ts).
import { straightTrail } from "./missile-trail";

/** The drawing calls a plume needs; a Phaser Graphics object has them. */
export type PlumeInk = {
  lineStyle(width: number, color: number, alpha: number): unknown;
  lineBetween(x1: number, y1: number, x2: number, y2: number): unknown;
};
type Point = { x: number; y: number };
/** A flame as layers drawn outer first: width, colour, opacity and share of the flame's length. */
type FlameLayer = readonly [width: number, color: number, alpha: number, scale: number];

const fighterFlame: readonly FlameLayer[] = [
  [7, 0xff521b, 0.3, 1],
  [4, 0xffa43a, 0.85, 0.8],
  [2, 0xfff4bf, 1, 0.48],
];
const enemyFlame: readonly FlameLayer[] = [
  [5, 0xff521b, 0.3, 1],
  [3, 0xffa43a, 0.85, 0.8],
  [1.5, 0xfff4bf, 1, 0.48],
];
/** From a fighter missile's centre back to its nozzle, in playfield pixels. */
const fighterNozzle = 5;
/** From an enemy missile's centre back to its nozzle, its flame's length, both in playfield pixels, and its thickness. */
const enemyPlume = { nozzle: 7, flame: 8, thickness: 1 };
/** How far the flame's length flickers, in pixels, and how fast, in radians per millisecond. */
const fighterFlicker = 3;
const enemyFlicker = 2;
const flickerRate = 0.09;
const enemySmoke = { width: 2.5, color: 0xff9b46 };

/**
 * A fighter missile's flame behind `shot` (heading `rotation`, clockwise from straight up), `length`
 * pixels long at full `power` and thicker as power rises; `now` is the clock in milliseconds.
 */
export function drawFighterPlume(
  ink: PlumeInk,
  shot: Point & { rotation: number },
  power: number,
  length: number,
  now: number,
) {
  const dx = -Math.sin(shot.rotation),
    dy = Math.cos(shot.rotation);
  const x = shot.x + dx * fighterNozzle,
    y = shot.y + dy * fighterNozzle;
  const flame = (length + fighterFlicker * Math.sin(now * flickerRate)) * power;
  for (const [width, color, alpha, scale] of fighterFlame) {
    ink.lineStyle(width * Math.sqrt(power), color, alpha);
    ink.lineBetween(x, y, x + dx * flame * scale, y + dy * flame * scale);
  }
}

/**
 * An enemy missile's fading smoke trail and flame behind `at`, flying at (`vx`, `vy`) for `age`
 * seconds. Each missile flickers out of step with the others, by its x position. Nothing for a missile at rest.
 * `size` fits it to a larger missile.
 */
export function drawEnemyPlume(
  ink: PlumeInk,
  at: Point,
  vx: number,
  vy: number,
  age: number,
  now: number,
  size = enemyPlume,
) {
  const speed = Math.hypot(vx, vy);
  if (speed === 0) return;
  const backX = -vx / speed,
    backY = -vy / speed;
  const tailX = at.x + backX * size.nozzle,
    tailY = at.y + backY * size.nozzle;
  for (const { fromX, fromY, toX, toY, alpha } of straightTrail(tailX, tailY, vx, vy, age)) {
    ink.lineStyle(enemySmoke.width * size.thickness, enemySmoke.color, alpha);
    ink.lineBetween(fromX, fromY, toX, toY);
  }
  const length = size.flame + enemyFlicker * Math.sin(now * flickerRate + at.x);
  for (const [width, color, alpha, scale] of enemyFlame) {
    ink.lineStyle(width * size.thickness, color, alpha);
    ink.lineBetween(tailX, tailY, tailX + backX * length * scale, tailY + backY * length * scale);
  }
}
