// Other enemies fear the patrol Warden (issue #57): while it is on screen and alive they are pushed
// out of a circle around it and hold their fire within a wider one. The push fades in and out with
// the Warden's presence, so nothing jumps as it arrives, swoops close or leaves. The radii and fade
// are the patrol's rules (src/patrol-warden.ts), so they tune with it.
import { patrolRules, type PatrolRules } from "./patrol-warden";
import type { Point } from "./valley";

type FearRules = Pick<PatrolRules, "fearRadius" | "holdFireRadius" | "fearEase">;

/** Where the feared Warden is, and how strongly the others fear it now, from 0 (not at all) to 1. */
export type WardenFear = { x: number; y: number; strength: number };

/** No Warden, no fear. */
export const noWardenFear: WardenFear = { x: 0, y: 0, strength: 0 };

/** Fear after `seconds`: it rises toward 1 while `warden` is present and falls to 0 once it is gone. */
export function stepWardenFear(
  fear: WardenFear,
  warden: Point | undefined,
  seconds: number,
  rules: FearRules = patrolRules,
): WardenFear {
  const change = rules.fearEase > 0 ? seconds / rules.fearEase : 1;
  const strength = warden ? Math.min(1, fear.strength + change) : Math.max(0, fear.strength - change);
  // A Warden that has gone leaves its last place behind, so the others drift back from there.
  return { x: warden?.x ?? fear.x, y: warden?.y ?? fear.y, strength };
}

/**
 * Where an enemy flying at `point` is drawn instead: pushed straight away from the Warden toward the
 * edge of the fear circle, by the current strength. Points outside the circle are unchanged, and the
 * push shrinks to nothing at its edge, so an enemy bends smoothly around the Warden.
 */
export function fearPush(point: Point, fear: WardenFear, rules: FearRules = patrolRules): Point {
  const dx = point.x - fear.x,
    dy = point.y - fear.y;
  const distance = Math.hypot(dx, dy);
  if (fear.strength <= 0 || distance >= rules.fearRadius) return point;
  // An enemy exactly at the Warden's centre is pushed down, away from where Wardens enter.
  const [ux, uy] = distance > 0 ? [dx / distance, dy / distance] : [0, 1];
  const push = (rules.fearRadius - distance) * fear.strength;
  return { x: point.x + ux * push, y: point.y + uy * push };
}

/** Whether an enemy at `point` holds its fire: while the Warden is feared and it is within the hold-fire circle. */
export const holdsFire = (point: Point, fear: WardenFear, rules: FearRules = patrolRules) =>
  fear.strength > 0 && Math.hypot(point.x - fear.x, point.y - fear.y) < rules.holdFireRadius;
