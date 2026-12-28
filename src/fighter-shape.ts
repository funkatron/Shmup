// The fighter and drone outlines, shared by the game (src/beam.ts) and the weapons tool.
// Edward's picks from the fighter art board, 2026-12-15 (agents/log.md): a lambda wing fighter at twice
// the old size, and drones after the X-47B, simplified, at one and a half times the old size.
type Trace = number[];

const scaled = (traces: Trace[], scale: number, centre: number, box: { w: number; h: number }) =>
  traces.map((trace) => trace.map((v, i) => (v - centre) * scale + (i % 2 ? box.h : box.w) / 2));

// Both outlines are designed nose up in a 32-unit box centred on (16, 16).
const designCentre = 16;
const lambdaWing: Trace[] = [
  [
    16, 2, 18, 8, 20, 13, 29, 21, 29, 23.5, 22, 20.5, 21, 26, 18, 24.5, 16, 27, 14, 24.5, 11, 26, 10, 20.5, 3, 23.5, 3,
    21,
  ].concat([12, 13, 14, 8, 16, 2]),
  [16, 6, 17.3, 12, 14.7, 12, 16, 6],
  [18, 8, 19, 19],
  [14, 8, 13, 19],
  [12.2, 25.4, 12.5, 29, 13.4, 24.9],
  [19.8, 25.4, 19.5, 29, 18.6, 24.9],
];
const batwing: Trace[] = [
  [16, 3, 22, 13, 30, 18, 30, 21, 22, 18.5, 19, 24, 16, 21.5, 13, 24, 10, 18.5, 2, 21, 2, 18, 10, 13, 16, 3],
  [14.5, 8.5, 17.5, 8.5],
];

/** Playfield pixels per design unit: twice the old fighter, which was drawn one to one. */
export const fighterScale = 2;
export const fighterBox = { w: 64, h: 64 };
export const fighterTraces = scaled(lambdaWing, fighterScale, designCentre, fighterBox);
/** The nose tip sits this far above the fighter's centre. */
export const fighterNose = (designCentre - 2) * fighterScale;
/** The wingtips sit this far to either side of the fighter's centre. */
export const fighterHalfSpan = (29 - designCentre) * fighterScale;

/** The drone spans about 15 px, one and a half times the old chevron. */
export const droneScale = 0.54;
export const droneBox = { w: 20, h: 18 };
export const droneTraces = scaled(batwing, droneScale, designCentre, droneBox);

/** Enemy shots and missiles hit the fighter within this distance of its centre: the old 8 px, doubled with the ship. */
export const fighterShotRadius = 8 * fighterScale;
/** Valley buildings hit the fighter within this distance of its centre. Its own number, so shots can be made fairer without moving it. */
export const fighterTerrainRadius = 8 * fighterScale;
/** The fighter touches an enemy's hull within this distance of its centre: its body, not its wings. */
export const fighterContactRadius = 6;
/** How much further the larger fighter reaches for a pickup than the old one did. */
export const fighterPickupReach = 8;
/** The tail sits this far below the fighter's centre. */
export const fighterTail = (29 - designCentre) * fighterScale;
/** Where the fighter's centre may go, so its nose, tail and wingtips stay on a `width` × `height` playfield. */
export const fighterLimits = (width: number, height: number) => ({
  left: fighterHalfSpan,
  right: width - fighterHalfSpan,
  top: fighterNose,
  bottom: height - fighterTail,
});
/** A shot hits a drone within this distance of its centre: the old 7 px at one and a half times. */
export const droneHitRadius = 10;
/** In Defensive formation drones catch shots from further away: the old 15 px, widened with the delta. */
export const droneGuardRadius = 20;
/** Trailing drones follow this many path samples behind the fighter and each other, clear of the longer tail. */
export const trailingSamples = 12;
