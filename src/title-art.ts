// The title's picture and lettering, as plain strokes in playfield pixels: the game's name over a detailed
// fighter with four drones, three callouts, and the menu at the lower left. Each callout blinks for three
// seconds in turn while its feature is shown in action (Edward, 2026-12-31). The numbers are those of the art
// board he approved, https://claude.ai/artifact/TmGQZ8G7PJ6WeNJXoARm4f. Drawing is src/title-scene.ts.
import { arcadeDisplay } from "./arcade-display";
import { droneBox, droneScale, droneTraces, fighterBox, fighterScale, fighterTraces } from "./fighter-shape";
import { rowAt, type MenuRow } from "./menu";
import { playfieldHeight, playfieldWidth } from "./resolution";
import type { TextAlign } from "./vector-font";

const strings = {
  high: "HI SCORE",
  name: "SURRENDER",
  stage: "GLASS MERIDIAN",
  cannon: "CANNON",
  missiles: "MISSILES",
  drones: "DRONES",
  start: "START",
  options: "OPTIONS",
  test: "TEST",
  sound: "TAP OR PRESS A KEY FOR SOUND",
  maker: "MEADE STREET 2026",
};

/** The features the callouts name, in the order they take their turns. */
export const titleFeatures = ["cannon", "missiles", "drones"] as const;
export type TitleFeature = (typeof titleFeatures)[number];
export type TitleRowId = "start" | "options" | "test";

type Ink = {
  color: number;
  width: number;
  opacity: number;
  /** The width of the soft line under it, if it glows. */
  glow?: number;
};
/** One line of the picture: x, y pairs, joined in order. */
export type TitleStroke = Ink & {
  part: "grid" | "rule" | "bolt" | "missile" | "trail" | "beam" | "drone" | "fighter" | "callout" | "box";
  points: number[];
  /** Which drone it belongs to. */
  drone?: number;
};
export type TitleText = Ink & {
  text: string;
  x: number;
  y: number;
  height: number;
  align: TextAlign;
  /** Set on a menu row's label and on a callout's: whose it is, and whether it is the one picked out. */
  row?: TitleRowId;
  callout?: TitleFeature;
  bright?: boolean;
};
export type TitleState = {
  high: number;
  /** The chosen row. */
  index: number;
  /** Whether the browser is still waiting for a tap or a key before it lets sound play. */
  soundLocked: boolean;
};

const color = {
  cyan: 0x79fff3,
  white: 0xeafffd,
  red: 0xff6f91,
  gold: 0xe9be83,
  purple: 0x8269ce,
  bolt: 0xfff458,
  missile: 0xffae50,
  drone: 0xc499ff,
};
const centre = playfieldWidth / 2;
const margin = 24;

// The menu.

const rowHeight = 30;
const labelDrop = 9;
const menuBox = { left: margin, right: 150 };
/** A tap this far across still counts as on the menu: the box and some room for a thumb. */
const menuReach = 180;
/** Where each row can be tapped, and where its box is drawn. */
export const titleRows: readonly { id: TitleRowId; y: number; height: number }[] = [
  { id: "start", y: 330, height: rowHeight },
  { id: "options", y: 364, height: rowHeight },
  { id: "test", y: 394, height: rowHeight },
];
export const titleMenuRows: readonly (MenuRow & { id: TitleRowId })[] = titleRows.map(({ id }) => ({
  id,
  label: strings[id],
  kind: "action",
}));
/** Rows whose screens are not built yet (M3 pieces 6 and 7): drawn dim, and choosing one does nothing. */
const unbuiltRows: readonly TitleRowId[] = ["options", "test"];

/** The row under a point, or none. */
export const titleRowAt = (x: number, y: number) => (x < menuReach ? rowAt(titleRows, y) : undefined);

const rowInk = {
  chosen: { color: color.white, width: 1.5, opacity: 1, glow: 4 },
  ready: { color: color.cyan, width: 1.2, opacity: 0.8 },
  unbuilt: { color: color.cyan, width: 1.2, opacity: 0.45 },
};

/** The box round the chosen row. */
export function titleMenuStrokes({ index }: TitleState): TitleStroke[] {
  const { y, height } = titleRows[index];
  const { left, right } = menuBox;
  const foot = y + height;
  const points = [left, y, right, y, right, foot, left, foot, left, y];
  return [{ part: "box", points, color: color.white, width: 1.2, opacity: 1 }];
}

function menuTexts({ index }: TitleState): TitleText[] {
  return titleRows.map(({ id, y }, i) => {
    const bright = i === index;
    const ink = bright ? rowInk.chosen : unbuiltRows.includes(id) ? rowInk.unbuilt : rowInk.ready;
    return { text: strings[id], x: 38, y: y + labelDrop, height: 12, align: "left", row: id, bright, ...ink };
  });
}

// The callouts and what they show.

const turnSeconds = 3;
/** A callout is lit and dimmed this often: two and a half blinks a second. */
const shadesPerSecond = 5;
const calloutShade = { lit: 1, dimmed: 0.2, waiting: 0.4 };
const callouts: Record<TitleFeature, { line: number[]; x: number; y: number; align: TextAlign }> = {
  cannon: { line: [184, 176, 236, 150, 336, 150], x: 336, y: 139, align: "right" },
  missiles: { line: [146, 232, 100, 196, 24, 196], x: 24, y: 185, align: "left" },
  drones: { line: [262, 246, 296, 276, 336, 276], x: 336, y: 265, align: "right" },
};

/** Whose turn it is at `seconds`, how far into it, and whether its callout is lit. */
function turnAt(seconds: number) {
  const inRound = seconds % (titleFeatures.length * turnSeconds);
  const index = Math.floor(inRound / turnSeconds);
  const into = inRound - index * turnSeconds;
  return { feature: titleFeatures[index], into, lit: Math.floor(into * shadesPerSecond) % 2 === 0 };
}

function calloutShadeAt(feature: TitleFeature, seconds: number) {
  const turn = turnAt(seconds);
  const active = turn.feature === feature;
  const opacity = active ? (turn.lit ? calloutShade.lit : calloutShade.dimmed) : calloutShade.waiting;
  return { active, opacity };
}

const calloutTexts = (seconds: number): TitleText[] =>
  titleFeatures.map((feature) => {
    const { x, y, align } = callouts[feature];
    const { active, opacity } = calloutShadeAt(feature, seconds);
    const ink = { color: active ? color.white : color.gold, width: 1, opacity };
    return { text: strings[feature], x, y, height: 7, align, callout: feature, bright: active, ...ink };
  });

const calloutLines = (seconds: number): TitleStroke[] =>
  titleFeatures.map((feature) => {
    const { active, opacity } = calloutShadeAt(feature, seconds);
    return {
      part: "callout",
      points: callouts[feature].line,
      color: color.gold,
      width: active ? 1.2 : 0.8,
      opacity,
    };
  });

/** The fighter's centre. */
const ship = { x: centre, y: 226 };

const bolts = { rows: 3, apart: 9.5, speed: 110, reach: 28, from: 166, length: 9, side: 2.8 };
function cannonFire(into: number): TitleStroke[] {
  return Array.from({ length: bolts.rows }, (_, i) => {
    const y = bolts.from - ((into * bolts.speed + i * bolts.apart) % bolts.reach);
    return [-bolts.side, bolts.side].map((side): TitleStroke => {
      const x = ship.x + side;
      return { part: "bolt", points: [x, y, x, y - bolts.length], color: color.bolt, width: 1.6, opacity: 1, glow: 4 };
    });
  }).flat();
}

/** Two pairs, each from its own rails: when it leaves, and how far out along the wing. */
const missilePairs = [
  { leaves: 0.2, rail: 34 },
  { leaves: 1.3, rail: 43.2 },
];
const missileTop = 134;
const trailSteps = 6;
function missileFire(into: number): TitleStroke[] {
  return missilePairs.flatMap(({ leaves, rail }) => {
    const age = into - leaves;
    if (age <= 0) return [];
    return [-1, 1].flatMap((side): TitleStroke[] => {
      const points: number[] = [];
      for (let step = 0; step <= trailSteps; step++) {
        const at = (age * step) / trailSteps;
        const y = 236 - at * at * 150 - at * 30;
        if (y < missileTop) break;
        points.push(ship.x + side * (rail + at * 34 - at * at * 9), y);
      }
      if (points.length < 4) return [];
      return [
        { part: "trail", points, color: color.missile, width: 1, opacity: 0.6 },
        { part: "missile", points: points.slice(-4), color: color.white, width: 2.2, opacity: 1, glow: 5 },
      ];
    });
  });
}

/** Each drone's place beside the fighter, and the one it moves to for its turn. */
const dronePlaces = [
  { rest: [-78, 16], ahead: [-28, -78] },
  { rest: [78, 16], ahead: [28, -78] },
  { rest: [-58, 62], ahead: [-64, -44] },
  { rest: [58, 62], ahead: [64, -44] },
];
const titleDroneScale = 1.1;
/** The drones fire once they are this share of the way ahead. */
const beamFrom = 0.75;
const beamTop = 128;
function drones(out: number): TitleStroke[] {
  return dronePlaces.flatMap(({ rest, ahead }, drone) => {
    const x = ship.x + rest[0] + (ahead[0] - rest[0]) * out;
    const y = ship.y + rest[1] + (ahead[1] - rest[1]) * out;
    const hull = placed(droneTraces, droneBox, titleDroneScale / droneScale, x, y).map((points): TitleStroke => ({
      part: "drone",
      drone,
      points,
      color: color.drone,
      width: 1.1,
      opacity: 1,
      glow: 3,
    }));
    if (out <= beamFrom) return hull;
    const beam = { part: "beam", color: color.drone, width: 1.4, opacity: 0.9, glow: 4 } as const;
    return [{ ...beam, points: [x, y - 16, x, beamTop] }, ...hull];
  });
}

/** Traces drawn about the middle of `box`, moved to `x`, `y` and enlarged. */
const placed = (traces: readonly number[][], box: { w: number; h: number }, scale: number, x: number, y: number) =>
  traces.map((trace) => trace.map((v, i) => (i % 2 ? y + (v - box.h / 2) * scale : x + (v - box.w / 2) * scale)));

// The title's fighter is the one flown, larger and with panel lines, intakes and a cockpit that would blur at
// its size in play. "On the title only, for now" (Edward, 2026-12-31). Like the hull, these are designed nose
// up in a 32-unit box. Those of the right half are drawn on both sides.
const designMiddle = 16;
const titleFighterScale = 4;
const panelLines = {
  bothSides: [
    [16.7, 4.4, 16.7, 2.9],
    [18.3, 10, 19.5, 12.6],
    [20.6, 15.5, 27.4, 21.6],
    [24, 19.6, 28.2, 22.2],
    [24.5, 17.6, 24.5, 20.6],
    [26.8, 19.6, 26.8, 22.3],
    [18.8, 23, 17.4, 23.6],
    [20.3, 20.6, 21.6, 21.2],
  ],
  middle: [
    [16, 2, 16, 0.6],
    [15.2, 9.5, 16.8, 9.5],
    [16, 13.5, 16, 17.6],
    [14.2, 16.5, 17.8, 16.5],
    [15.2, 18, 16.8, 18, 16.8, 21, 15.2, 21, 15.2, 18],
    [16, 21, 16, 24.6],
  ],
};
const mirrored = (trace: number[]) => trace.map((v, i) => (i % 2 ? v : 2 * designMiddle - v));
const designBox = { w: 2 * designMiddle, h: 2 * designMiddle };
const fighterStrokes: TitleStroke[] = [
  ...placed(fighterTraces, fighterBox, titleFighterScale / fighterScale, ship.x, ship.y),
  ...placed(
    [...panelLines.bothSides, ...panelLines.bothSides.map(mirrored), ...panelLines.middle],
    designBox,
    titleFighterScale,
    ship.x,
    ship.y,
  ),
].map((points) => ({ part: "fighter", points, color: color.cyan, width: 1.3, opacity: 1, glow: 4 }));

/** Everything that moves, at `seconds` since the title opened. The same time always gives the same picture. */
export function titleScene(seconds: number): TitleStroke[] {
  const { feature, into } = turnAt(seconds);
  const out = feature === "drones" ? Math.sin((Math.PI * into) / turnSeconds) : 0;
  return [
    ...(feature === "cannon" ? cannonFire(into) : []),
    ...(feature === "missiles" ? missileFire(into) : []),
    ...drones(out),
    ...fighterStrokes,
    ...calloutLines(seconds),
  ];
}

const horizon = 300;
/** What never changes: the ground's grid running to the horizon, and the rules round the name. */
export function titleBackdrop(): TitleStroke[] {
  const grid = { part: "grid", color: color.purple, width: 0.8, opacity: 0.5 } as const;
  const rule = { part: "rule", color: color.cyan, width: 1, opacity: 0.6 } as const;
  const across = Array.from({ length: 9 }, (_, i) => horizon + i * i * 2.9);
  const away = Array.from({ length: 17 }, (_, i) => i - 8);
  return [
    ...across.map((y) => ({ ...grid, points: [0, y, playfieldWidth, y] })),
    ...away.map((i) => ({ ...grid, points: [centre + i * 14, horizon, centre + i * 62, playfieldHeight] })),
    ...[42, 106].map((y) => ({ ...rule, points: [margin, y, playfieldWidth - margin, y] })),
  ];
}

const plain = { width: 1, opacity: 1 };
const middle = { x: centre, align: "center" } as const;
/** Every line of text on the title at `seconds`. */
export function titleTexts(state: TitleState, seconds: number): TitleText[] {
  const high = String(state.high).padStart(arcadeDisplay.digits, "0");
  const texts: TitleText[] = [
    { ...middle, ...plain, text: strings.high, y: 6, height: 6, color: color.red },
    { ...middle, ...plain, text: high, y: 17, height: 10, color: color.white, width: 1.1 },
    { ...middle, ...plain, text: strings.name, y: 54, height: 40, color: color.cyan, width: 3, glow: 8 },
    { ...middle, ...plain, text: strings.stage, y: 114, height: 7, color: color.gold },
    { ...middle, ...plain, text: strings.maker, y: 462, height: 6, color: color.red },
    ...calloutTexts(seconds),
    ...menuTexts(state),
  ];
  if (state.soundLocked)
    texts.push({ ...plain, text: strings.sound, x: margin, y: 438, height: 7, align: "left", color: color.gold });
  return texts;
}
