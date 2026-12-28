// What is left for a moment where a projectile is destroyed (Edward, 2026-12-25): an energy shot
// leaves a phosphor sphere, and a missile a small explosion that its momentum carries on. The game
// says where and how fast (src/main.ts); ageing, movement and drawing are here.

/** The drawing calls an ending needs; a Phaser Graphics object has them. */
export type EndInk = {
  fillStyle(color: number, alpha: number): unknown;
  fillCircle(x: number, y: number, radius: number): unknown;
  lineStyle(width: number, color: number, alpha: number): unknown;
  strokeCircle(x: number, y: number, radius: number): unknown;
  lineBetween(x1: number, y1: number, x2: number, y2: number): unknown;
};
type Point = { x: number; y: number };
export type ShotEndKind = "energy" | "enemyMissile" | "fighterMissile" | "shield";
/** An ending under way: where the projectile was, its velocity then in pixels per second, and its age in seconds. */
export type ShotEnd = Point & { kind: ShotEndKind; vx: number; vy: number; age: number };

/**
 * Each kind's length in seconds and the radius it grows to, in playfield pixels. An explosion loses the
 * missile's speed over `carrySeconds`, and drifts at most `mostDrift` pixels.
 */
export const shotEndRules: Record<
  ShotEndKind,
  { seconds: number; radius: number; carrySeconds: number; mostDrift: number }
> = {
  // A sphere stays where the shot was.
  energy: { seconds: 0.45, radius: 13, carrySeconds: 0, mostDrift: 0 },
  // Carried well on toward the fighter, as the missile was flying (Edward, 2026-12-25).
  enemyMissile: { seconds: 0.8, radius: 12, carrySeconds: 0.8, mostDrift: 160 },
  // Three times as fast as an enemy's, so held back to stay by what it hit.
  fighterMissile: { seconds: 0.55, radius: 12, carrySeconds: 0.2, mostDrift: 36 },
  // The automatic shield's pulse, about the fighter. It sweeps past every edge of the playfield, so it
  // reads as what cleared the sky; 150 px in half a second was too subtle (Edward, 2026-12-27).
  shield: { seconds: 0.8, radius: 520, carrySeconds: 0, mostDrift: 0 },
};
/** At most this many endings show at once; the oldest goes first. */
export const mostShotEnds = 32;

const startRadius = 3;
/** The sphere glows in the phosphor's teal, not the shot's magenta, so it never reads as a live shot. */
const phosphor = 0x68e7e3;
const whiteHot = 0xfffff5;
/** The fireball's layers, outer first, in the missile flame's colours: colour, opacity and share of the radius. */
const fireball = [
  [0xff521b, 0.35, 1],
  [0xffa43a, 0.6, 0.68],
  [0xfff4bf, 0.95, 0.36],
] as const;
const spark = { count: 7, color: 0xffa43a, width: 1.4, reach: 1.7, length: 5 };
/** Turns each spark by the golden angle, so they spread evenly without random numbers. */
const goldenAngle = 2.399963;

/** Adds an ending, dropping the oldest when there are too many. */
export function addShotEnd(ends: ShotEnd[], kind: ShotEndKind, at: Point, vx = 0, vy = 0) {
  ends.push({ kind, x: at.x, y: at.y, vx, vy, age: 0 });
  if (ends.length > mostShotEnds) ends.shift();
}

/** The endings still showing after `seconds` more. */
export const stepShotEnds = (ends: readonly ShotEnd[], seconds: number): ShotEnd[] =>
  ends.map((end) => ({ ...end, age: end.age + seconds })).filter((end) => end.age < shotEndRules[end.kind].seconds);

/** Where an ending is now: an explosion drifts on along the missile's path, slowing. */
export function shotEndCentre({ kind, x, y, vx, vy, age }: ShotEnd): Point {
  const { carrySeconds, mostDrift } = shotEndRules[kind];
  const drift = Math.hypot(vx, vy) * carrySeconds;
  if (!drift) return { x, y };
  const carried = Math.min(1, mostDrift / drift) * carrySeconds * (1 - Math.exp(-age / carrySeconds));
  return { x: x + vx * carried, y: y + vy * carried };
}

export function drawShotEnd(ink: EndInk, end: ShotEnd) {
  const { x, y } = shotEndCentre(end);
  const progress = Math.min(1, end.age / shotEndRules[end.kind].seconds);
  const fade = (1 - progress) ** 1.3;
  const radius = startRadius + (shotEndRules[end.kind].radius - startRadius) * (1 - (1 - progress) ** 3);
  if (end.kind === "shield") {
    // Rings only: a filled disc this wide would hide the fighter it protects.
    ink.lineStyle(18, phosphor, 0.3 * fade);
    ink.strokeCircle(x, y, radius);
    ink.lineStyle(5, whiteHot, fade);
    ink.strokeCircle(x, y, radius);
    // Two fainter rings follow the first out.
    for (const share of [0.8, 0.6]) {
      ink.lineStyle(3, phosphor, 0.6 * fade);
      ink.strokeCircle(x, y, radius * share);
    }
    return;
  }
  if (end.kind === "energy") {
    ink.fillStyle(phosphor, 0.12 * fade);
    ink.fillCircle(x, y, radius * 1.5);
    ink.fillStyle(phosphor, 0.28 * fade);
    ink.fillCircle(x, y, radius);
    ink.lineStyle(3, phosphor, 0.3 * fade);
    ink.strokeCircle(x, y, radius);
    ink.lineStyle(1, whiteHot, 0.8 * fade);
    ink.strokeCircle(x, y, radius);
    // The core burns out first, as the screen's phosphor does where the beam struck.
    ink.fillStyle(whiteHot, fade ** 3);
    ink.fillCircle(x, y, startRadius * 1.6 * (1 - progress));
    return;
  }
  for (const [color, alpha, share] of fireball) {
    ink.fillStyle(color, alpha * fade);
    ink.fillCircle(x, y, radius * share);
  }
  ink.lineStyle(spark.width, spark.color, fade);
  for (let i = 0; i < spark.count; i++) {
    const dx = Math.cos(i * goldenAngle),
      dy = Math.sin(i * goldenAngle);
    const head = radius * spark.reach * (0.7 + 0.3 * Math.sin(i * 7.3) ** 2);
    const tail = Math.max(0, head - spark.length * (1 - progress));
    ink.lineBetween(x + dx * tail, y + dy * tail, x + dx * head, y + dy * head);
  }
}
