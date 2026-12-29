// The silos a curtain's cruise missiles launch from (Edward, 2026-12-29: "it would be cool if the missiles
// launched vertically from the top of the screen out of missile silos. And then tip their nose down"). A
// battery of nine rides the street, one silo under each lane. Before a curtain the lids over its lanes slide
// open and glow; the two over its gap stay shut, so the open silos show where not to be. Everything here is a
// pure function of the time since the curtain's beat. The missiles' climb is in src/cruise-climb.ts.
import { closedLanes, curtainLanes } from "./curtain-shapes";
import { routeCurtains, type RouteCurtain } from "./meridian";
import { streetSpeed, type HangarInk } from "./patrol-hangar";
import { blockDepth, streetView } from "./scenery";

type Point = { x: number; y: number };

export const siloTimes = {
  /** Seconds before the beat that the lids begin to open. */
  warn: 0.85,
  /** Seconds a lid takes to open or close. */
  lid: 0.5,
  /** Seconds after the beat that the lids close: the last missile has left by then. */
  close: 1.6,
  /** Seconds before and after the beat that the battery is on screen. */
  enter: 3.4,
  leave: 7.6,
};

/** The curtain's lanes on the playfield: the first one's x, and how far apart they are. */
const firstLaneX = 20;
const laneSpacing = 40;
export const laneX = (lane: number) => firstLaneX + lane * laneSpacing;

/** Where the battery's middle is at the beat, in world units: in the upper part of the screen. */
const beatY = -170;
/** The deck the silos are set in, in world units, and how high its top stands. */
const deck = { halfWidth: 290, halfDepth: 21, height: 9 };
const siloRadius = 12;
/** The street's scale where the battery is at the beat, so that its silos stand under the lanes. */
const beatScale = streetView(1, beatY, deck.height, 180)[0] - streetView(0, beatY, deck.height, 180)[0];
/** How far in front of a battery overhead scenery is left out, in world units. */
const clearance = 200;

const tone = {
  wall: 0x0c0a14,
  deck: 0x1c1729,
  edge: 0x8a6ab0,
  hazard: 0xe9be83,
  pit: 0x050408,
  lid: 0x3a3157,
  rim: 0x54457a,
  glow: 0xff6948,
  flash: 0xfff4bf,
};
const lampFlashesPerSecond = 4;
const launchFlashSeconds = 0.25;

const worldX = (lane: number) => (laneX(lane) - 180) / beatScale;
/** Where a battery's middle is down the street, in world units, `sinceBeat` seconds after its beat. */
export const batteryY = (sinceBeat: number) => beatY + sinceBeat * streetSpeed;

/** Where the mouth of `lane`'s silo is on the playfield, `sinceBeat` seconds after the beat, with the fighter at `shipX`. */
export function siloMouth(lane: number, sinceBeat: number, shipX: number): Point {
  const [x, y] = streetView(worldX(lane), batteryY(sinceBeat), deck.height, shipX);
  return { x, y };
}

/** The curtains whose silos are on screen `elapsed` seconds into the route. */
export const silosInSight = (elapsed: number) =>
  routeCurtains.filter(({ time }) => elapsed > time - siloTimes.enter && elapsed < time + siloTimes.leave);

/** Whether overhead scenery from the city block of route time `blockTime` would hide a battery as it launches. */
export const hidesSilos = (blockTime: number) =>
  routeCurtains.some(({ time }) => {
    const ahead = -beatY - (blockTime - time) * streetSpeed;
    return ahead > -blockDepth && ahead < clearance;
  });

/** How far the lids over a curtain's lanes are open, from 0 to 1. They stay shut if it does not launch. */
export function lidsOpen(sinceBeat: number, launching: boolean) {
  if (!launching) return 0;
  const opening = (sinceBeat + siloTimes.warn) / siloTimes.lid;
  const closing = (sinceBeat - siloTimes.close) / siloTimes.lid;
  return Math.max(0, Math.min(1, opening, 1 - closing));
}

/** Draws the battery of `curtain`; `launched` holds the seconds since each lane's missile left, where one has. */
export function drawSilos(
  ink: HangarInk,
  curtain: RouteCurtain,
  sinceBeat: number,
  launching: boolean,
  launched: ReadonlyMap<number, number>,
  shipX: number,
) {
  const y0 = batteryY(sinceBeat);
  const at = (x: number, y: number, height: number): Point => {
    const [sx, sy] = streetView(x, y0 + y, height, shipX);
    return { x: sx, y: sy };
  };
  const band = (near: number, far: number, low: number, high: number) => [
    at(-deck.halfWidth, far, high),
    at(deck.halfWidth, far, high),
    at(deck.halfWidth, near, low),
    at(-deck.halfWidth, near, low),
  ];
  const disc = (x: number, y: number, radius: number) =>
    Array.from({ length: 14 }, (_, i) => {
      const angle = (i / 14) * Math.PI * 2;
      return at(x + radius * Math.cos(angle), y + radius * Math.sin(angle), deck.height);
    });
  const fill = (points: Point[], color: number, alpha = 1) => {
    ink.fillStyle(color, alpha);
    ink.fillPoints(points, true);
  };
  const outline = (points: Point[], width: number, color: number, alpha = 1) => {
    ink.lineStyle(width, color, alpha);
    ink.strokePoints(points, true, true);
  };
  const { halfDepth, height } = deck;
  fill(band(halfDepth, halfDepth, 0, height), tone.wall);
  const top = band(halfDepth, -halfDepth, height, height);
  fill(top, tone.deck);
  outline(top, 1, tone.edge, 0.8);
  const open = lidsOpen(sinceBeat, launching);
  const lit = (sinceBeat * lampFlashesPerSecond + 100) % 1 < 0.6;
  const closed = closedLanes(curtain.gap);
  for (let lane = 0; lane < curtainLanes; lane++) {
    const x = worldX(lane);
    const share = closed.includes(lane) ? open : 0;
    fill(disc(x, 0, siloRadius + 3), tone.rim);
    if (share > 0) {
      fill(disc(x, 0, siloRadius), tone.pit);
      fill(disc(x, 2, siloRadius * 0.62), tone.glow, 0.75 * share);
    }
    const age = launched.get(lane);
    if (age !== undefined && age < launchFlashSeconds)
      fill(disc(x, 0, siloRadius * (1 + 3 * age)), tone.flash, 1 - age / launchFlashSeconds);
    // The lid slides back off its silo and lies behind it.
    const lid = disc(x, -share * siloRadius * 1.75, siloRadius * (1 - 0.25 * share));
    fill(lid, tone.lid);
    outline(lid, 1, tone.edge, 0.9);
    outline(disc(x, 0, siloRadius + 3), 1.3, share > 0 && lit ? tone.glow : tone.hazard, share > 0 ? 1 : 0.35);
  }
}
