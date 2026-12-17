// The missile radar and lock marks drawn over the playfield: the radar cone with its pulsing arc, the
// dashed line from the fighter's nose to each lock, and the corner brackets around each locked enemy.
// The game decides what is locked and in which colour (src/main.ts); these only draw.
import { radarHalfAngle, radarPulse, radarRange, type RadarRules } from "./missile-radar";

/** The drawing calls these need; a Phaser Graphics object has them. */
export type LockInk = {
  lineStyle(width: number, color: number, alpha: number): unknown;
  fillStyle(color: number, alpha: number): unknown;
  beginPath(): unknown;
  arc(x: number, y: number, radius: number, start: number, end: number): unknown;
  strokePath(): unknown;
  slice(x: number, y: number, radius: number, start: number, end: number): unknown;
  fillPath(): unknown;
  lineBetween(x1: number, y1: number, x2: number, y2: number): unknown;
};
type Point = { x: number; y: number };

export const radarColor = 0x9affdf;
/** Fading arcs drawn behind the pulse, and the gap between them in pixels. */
const radarTrailArcs = 4;
const radarTrailGap = 6;
/** The dashed lock line: dash and gap lengths in pixels. */
const lockDash = 3;
const lockGap = 5;
/** Length of each bracket's arms in pixels. */
const bracketArm = 4;
/** Phaser measures arcs clockwise from the +x axis; the radar measures from straight up. */
const up = -Math.PI / 2;

/** The cone, and the arc that pulses out from the nose `seconds` into the radar's cycle, fading at the rim. */
export function drawRadar(ink: LockInk, nose: Point, rules: RadarRules, seconds: number) {
  const range = radarRange(rules),
    half = radarHalfAngle(rules),
    pulse = radarPulse(seconds, rules);
  const arc = (radius: number, width: number, alpha: number) => {
    if (radius <= 0) return;
    ink.lineStyle(width, radarColor, alpha);
    ink.beginPath();
    ink.arc(nose.x, nose.y, radius, up - half, up + half);
    ink.strokePath();
  };
  ink.fillStyle(radarColor, 0.05);
  ink.slice(nose.x, nose.y, range, up - half, up + half);
  ink.fillPath();
  ink.lineStyle(1, radarColor, 0.35);
  ink.strokePath();
  const strength = 1 - 0.7 * pulse.travelled;
  for (let i = 1; i <= radarTrailArcs; i++)
    arc(pulse.radius - i * radarTrailGap, 4, 0.18 * strength * (1 - i / (radarTrailArcs + 1)));
  arc(pulse.radius, 2, strength);
}

/** A dashed line from `from` to `to`, starting with a dash; nothing when they meet. */
export function drawLockLine(ink: LockInk, from: Point, to: Point, color: number) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (!length) return;
  const dx = (to.x - from.x) / length,
    dy = (to.y - from.y) / length;
  ink.lineStyle(1.5, color, 0.8);
  for (let at = 0; at < length; at += lockDash + lockGap) {
    const end = Math.min(length, at + lockDash);
    ink.lineBetween(from.x + dx * at, from.y + dy * at, from.x + dx * end, from.y + dy * end);
  }
}

/** Four corner brackets `halfWidth` to each side and `halfHeight` above and below `center`, arms pointing in. */
export function drawLockBrackets(ink: LockInk, center: Point, halfWidth: number, halfHeight: number, color: number) {
  ink.lineStyle(1, color, 0.9);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const x = center.x + side * halfWidth,
        y = center.y + end * halfHeight;
      ink.lineBetween(x, y, x - side * bracketArm, y);
      ink.lineBetween(x, y, x, y - end * bracketArm);
    }
  }
}
