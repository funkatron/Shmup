// Drone lasers: every drone fires together while the cannon is held, each along its own heading.
import { playfieldHeight, playfieldWidth } from "./resolution";

// Beam speed and length from Edward's weapons tool paste, build 9a18a99 (agents/log.md).
export const droneRules = {
  /** Seconds between drone volleys (two shots per second per drone, from Edward's Tune run on 7d3dafa). */
  volleySeconds: 0.5,
  /** A beam's length, as a share of the playfield's height. */
  lengthShare: 0.5,
  /** How fast a beam's head travels, in playfield heights per second. */
  speedShare: 3.75,
  /** Damage a beam deals each enemy it passes through (Edward's weapons tool paste, 2026-12-16; was 1). */
  damage: 2,
  // Defensive formation (Edward, 2026-12-18): the drones guard a circle around the fighter, firing
  // on their own at enemy shots inside it, and ram any shot that gets close to the fighter.
  /** Radius of the guard circle around the fighter's centre (Edward's weapons tool paste, build 96dcc40; was 78, three fighter widths across). */
  guardRadius: 89,
  /** Seconds between Defensive volleys: four times as often as the other formations. */
  guardVolleySeconds: 0.125,
  /** Defensive beams' length and width, as a share of a normal beam's (Edward's paste, build 96dcc40; was 0.5). */
  guardBeamScale: 0.2,
  /** How much faster Defensive drones turn than in the other formations. */
  guardTurnScale: 3,
  /**
   * A shot nearer the fighter's centre than this sends the nearest drone to ram it. It began as
   * twice the fighter's 16 px hit radius, so the drone meets the shot before it hits (Edward asked
   * for 25% larger than the hit circle, but a shot crosses that last gap in under a frame). It is its
   * own number now, so a smaller hit radius does not pull the drones in.
   */
  ramRadius: 32,
  /** A ramming drone's speed, in pixels per second. */
  ramSpeed: 1500,
};
export type DroneRules = typeof droneRules;

/** Seconds between drone volleys (two shots per second per drone, from Edward's Tune run on 7d3dafa). */
export const droneVolleyInterval = droneRules.volleySeconds;

/**
 * Advances the shared volley timer by one frame and returns its new value. While the cannon is
 * held and the timer has run out, calls `fire`, which returns how many drones fired. The timer
 * restarts only when at least one did, so drones waiting for a target fire as soon as one appears.
 * The timer keeps running while the cannon is released, so tapping cannon cannot beat the rate.
 */
export function droneVolley(
  cooldown: number,
  seconds: number,
  cannonHeld: boolean,
  fire: () => number,
  rules: DroneRules = droneRules,
  interval: number = rules.volleySeconds,
) {
  const remaining = Math.max(0, cooldown - seconds);
  if (!cannonHeld || remaining > 0.000001) return remaining;
  return fire() > 0 ? interval : remaining;
}

/** Unit direction of a beam from a drone rotated `rotation` radians clockwise from straight up. */
export function beamHeading(rotation: number) {
  return { dx: Math.sin(rotation), dy: -Math.cos(rotation) };
}

type Point = { x: number; y: number };

/** A beam in flight: where it was launched (shifted as its drone moves sideways), its heading, and how far its head has gone. */
export type BeamFlight = { x: number; y: number; dx: number; dy: number; distance: number };

/** The beam's head, its tail, and the tail as it was last frame, so the frame's whole sweep can be tested. */
export type BeamSpan = { head: Point; tail: Point; sweptTail: Point };

/** Margin beyond the playfield, in pixels, that a beam must clear entirely before it is gone. */
const offscreenMargin = 20;
/** Distance past its own length after which a beam is dropped regardless. */
const beamRunout = 1200;

/**
 * Moves `beam` along for one frame. While its drone flies (`drone` given), the beam slides sideways
 * with it but keeps its launch heading and forward travel. Returns the span it covers this frame.
 */
export function stepBeam(
  beam: BeamFlight,
  drone: Point | undefined,
  seconds: number,
  rules: DroneRules = droneRules,
): BeamSpan {
  const length = playfieldHeight * rules.lengthShare,
    speed = playfieldHeight * rules.speedShare;
  if (drone) {
    const lateral = (drone.x - beam.x) * -beam.dy + (drone.y - beam.y) * beam.dx;
    beam.x -= beam.dy * lateral;
    beam.y += beam.dx * lateral;
  }
  const previous = beam.distance;
  beam.distance += speed * seconds;
  const point = (d: number) => ({ x: beam.x + beam.dx * d, y: beam.y + beam.dy * d });
  return {
    tail: point(Math.max(0, beam.distance - length)),
    head: point(beam.distance),
    sweptTail: point(Math.max(0, previous - length)),
  };
}

/** Where this frame's sweep stops: the head, or `wall` of the way from the swept tail to the head. */
export function beamEnd({ head, sweptTail }: BeamSpan, wall: number | undefined): Point {
  return wall === undefined
    ? head
    : {
        x: sweptTail.x + (head.x - sweptTail.x) * wall,
        y: sweptTail.y + (head.y - sweptTail.y) * wall,
      };
}

/** Whether a beam is finished: stopped by a wall, run out, or wholly off one side of the playfield. */
export function beamGone(beam: BeamFlight, { head, tail }: BeamSpan, hitWall: boolean, rules: DroneRules = droneRules) {
  const length = playfieldHeight * rules.lengthShare;
  const low = -offscreenMargin,
    right = playfieldWidth + offscreenMargin,
    bottom = playfieldHeight + offscreenMargin;
  return (
    hitWall ||
    beam.distance > length + beamRunout ||
    (tail.x < low && head.x < low) ||
    (tail.x > right && head.x > right) ||
    (tail.y < low && head.y < low) ||
    (tail.y > bottom && head.y > bottom)
  );
}
