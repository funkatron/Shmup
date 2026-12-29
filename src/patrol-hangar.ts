// The ground hangar a patrol Warden climbs out of (Edward, 2026-12-26). It rides the street like any
// building, its two doors part in the middle, and the Warden rises through the opening. When it comes
// and how far its doors are open are pure functions of the route's clock; the Warden's own flight is in
// src/patrol-warden.ts, and the scene asks each step whether a Warden may launch (src/main.ts).
import { passSeconds, route, routeSection } from "./meridian";
import { blockDepth, cityScrollSpeed, streetView, type Ground } from "./scenery";

type Point = { x: number; y: number };

/** Seconds after the hangar's pass begins, for each thing it does. */
export const hangarTimes = {
  /** Its warning lamps start to flash. */
  warn: 2,
  /** Its doors begin to part, if a Warden is to launch. */
  open: 3,
  /** The doors stand open and the Warden lifts off. */
  launch: 4,
  /** The doors close again behind it. */
  close: 6.5,
  /** It has scrolled off the foot of the screen. */
  gone: 12.5,
};
/** Seconds the doors take to open or close. */
const doorSeconds = hangarTimes.launch - hangarTimes.open;

/** The street's speed under the city's camera, in world units a second. */
export const streetSpeed = cityScrollSpeed;
/** Where its middle is as the pass begins, in world units: just above the top of the screen. */
const startY = -385;
/** Half its width and depth, and half those of the opening in its roof, in world units; and its height and the bay's depth. */
const shell = { halfWidth: 104, halfDepth: 62, bayWidth: 78, bayDepth: 44, height: 16, floor: -26 };

const tone = {
  wall: 0x0c0a14,
  roof: 0x1c1729,
  edge: 0x8a6ab0,
  bay: 0x050408,
  bayFloor: 0x171026,
  guide: 0xe9be83,
  door: 0x2b2440,
  rib: 0x54457a,
  hazard: 0xe9be83,
  lamp: 0xff6948,
};
const lampFlashesPerSecond = 3;
/** How far behind the bay's middle a Warden parks, as a share of the bay's half depth, so its nose stays behind the front lip. */
const parkedBack = 0.45;
/** How far in front of the hangar overhead scenery is left out, in world units. */
const launchClearance = 230;

/**
 * Seconds since a hangar's pass began, at `elapsed` seconds into the route; undefined when none is on
 * screen. A hangar is still leaving as the next pass begins.
 */
export function hangarAge(elapsed: number): number | undefined {
  const intoPass = elapsed % passSeconds;
  if (routeSection(elapsed).patrol) return intoPass;
  const age = intoPass + passSeconds;
  return elapsed >= passSeconds && routeSection(elapsed - passSeconds).patrol && age < hangarTimes.gone
    ? age
    : undefined;
}

/** Whether a Warden about to launch is waiting in the bay, to be seen in shadow as the doors part. */
export const wardenWaits = (age: number, launching: boolean) =>
  launching && age >= hangarTimes.open && age < hangarTimes.launch;

/** How far the doors are open, from 0 shut to 1 fully open. They stay shut when no Warden launches. */
export function doorsOpen(age: number, launching: boolean) {
  if (!launching) return 0;
  const opening = (age - hangarTimes.open) / doorSeconds;
  const closing = (age - hangarTimes.close) / doorSeconds;
  const share = Math.max(0, Math.min(1, opening, 1 - closing));
  return share * share * (3 - 2 * share);
}

/** The route seconds at which each hangar's pass begins. */
const hangarPasses = route.flatMap((section, pass) => (section.patrol ? [pass * passSeconds] : []));

/**
 * Whether anything crossing overhead from the city block of route time `blockTime` would hide a launch.
 * Overhead scenery stands nearer the camera, so it is the pieces some way in front of a hangar that pass
 * over it as the Warden climbs. A block's route time is fixed, so its bridge never comes or goes in view.
 */
export function hidesLaunch(blockTime: number) {
  return hangarPasses.some((start) => {
    const ahead = -startY - (blockTime - start) * streetSpeed;
    return ahead > -blockDepth && ahead < launchClearance;
  });
}

const middle = (age: number) => startY + age * streetSpeed;

/** Where a Warden waits on the bay's floor, on screen, with the fighter at `shipX`. */
export function hangarBay(age: number, shipX: number): Point {
  const [x, y] = streetView(0, middle(age) - shell.bayDepth * parkedBack, shell.floor, shipX);
  return { x, y };
}

/** The drawing calls a hangar needs; a Phaser Graphics object has them. */
export type HangarInk = {
  fillStyle(color: number, alpha: number): unknown;
  fillPoints(points: Point[], closeShape: boolean): unknown;
  fillCircle(x: number, y: number, radius: number): unknown;
  lineStyle(width: number, color: number, alpha: number): unknown;
  strokePoints(points: Point[], closeShape: boolean, closePath: boolean): unknown;
  lineBetween(x1: number, y1: number, x2: number, y2: number): unknown;
};

/**
 * Draws the hangar `age` seconds into its pass, its doors `open` from 0 to 1: the building and its bay on
 * `under`, then the doors and what stands above them on `over`, so a waiting Warden fits between the two.
 */
export function drawHangar(under: HangarInk, over: HangarInk, age: number, open: number, shipX: number) {
  let ink = under;
  const y0 = middle(age);
  const at = ([x, y]: Ground, height: number): Point => {
    const [sx, sy] = streetView(x, y0 + y, height, shipX);
    return { x: sx, y: sy };
  };
  const box = (x0: number, x1: number, v0: number, v1: number): Ground[] => [
    [x0, v0],
    [x1, v0],
    [x1, v1],
    [x0, v1],
  ];
  const face = (points: Point[], fill: number, edge?: number, edgeAlpha = 1) => {
    ink.fillStyle(fill, 1);
    ink.fillPoints(points, true);
    if (edge === undefined) return;
    ink.lineStyle(1, edge, edgeAlpha);
    ink.strokePoints(points, true, true);
  };
  const line = (from: Ground, to: Ground, height: number) => {
    const a = at(from, height),
      b = at(to, height);
    ink.lineBetween(a.x, a.y, b.x, b.y);
  };
  const { halfWidth, halfDepth, bayWidth, bayDepth, height, floor } = shell;
  // Walls: each side of the footprint joined to the roof above it.
  const foot = box(-halfWidth, halfWidth, -halfDepth, halfDepth);
  foot.forEach((corner, i) => {
    const next = foot[(i + 1) % foot.length];
    face([at(corner, 0), at(next, 0), at(next, height), at(corner, height)], tone.wall, tone.edge, 0.3);
  });
  face(
    foot.map((corner) => at(corner, height)),
    tone.roof,
    tone.edge,
    0.8,
  );
  const bay = box(-bayWidth, bayWidth, -bayDepth, bayDepth);
  if (open > 0) {
    face(
      bay.map((corner) => at(corner, height)),
      tone.bay,
    );
    // The floor lies deep, so it shifts against the opening; it is kept inside what the opening shows.
    const deep = box(-bayWidth * 0.8, bayWidth * 0.8, -bayDepth * 0.8, bayDepth * 0.35);
    face(
      deep.map((corner) => at(corner, floor)),
      tone.bayFloor,
      tone.guide,
      0.5,
    );
    ink.lineStyle(1, tone.guide, 0.7);
    for (const v of [-0.55, -0.22, 0.1]) line([-bayWidth * 0.5, bayDepth * v], [bayWidth * 0.5, bayDepth * v], floor);
  }
  ink = over;
  // Two doors meet in the middle and slide outward under the roof.
  for (const side of [-1, 1]) {
    const inner = side * bayWidth * open;
    const outer = side * bayWidth;
    if (open >= 1) continue;
    face(
      box(inner, outer, -bayDepth, bayDepth).map((corner) => at(corner, height)),
      tone.door,
      tone.edge,
      0.9,
    );
    ink.lineStyle(1, tone.rib, 0.8);
    for (const share of [0.35, 0.7]) {
      const x = inner + side * bayWidth * share;
      if (Math.abs(x) < bayWidth) line([x, -bayDepth], [x, bayDepth], height);
    }
    ink.lineStyle(2, tone.hazard, 0.9);
    line([inner + side * 2, -bayDepth], [inner + side * 2, bayDepth], height);
  }
  ink.lineStyle(1.5, tone.edge, 1);
  ink.strokePoints(
    bay.map((corner) => at(corner, height)),
    true,
    true,
  );
  const lit = age >= hangarTimes.warn && age < hangarTimes.close && (age * lampFlashesPerSecond) % 1 < 0.5;
  ink.fillStyle(tone.lamp, lit ? 1 : 0.3);
  for (const [x, v] of box(-halfWidth + 12, halfWidth - 12, -halfDepth + 9, halfDepth - 9)) {
    const lamp = at([x, v], height);
    ink.fillCircle(lamp.x, lamp.y, 2.2);
  }
}
