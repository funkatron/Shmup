// The title's picture and lettering, as plain strokes in playfield pixels: the game's name over a detailed
// fighter with four drones, three callouts, and the menu at the lower left. Each callout blinks for three
// seconds in turn while its feature is shown in action (Edward, 2026-12-31). The layout is that of the art board
// he approved, https://claude.ai/artifact/TmGQZ8G7PJ6WeNJXoARm4f. The weapons themselves are the flight's own,
// in src/title-weapons.ts, and src/title-scene.ts draws it all.
import { arcadeDisplay } from "./arcade-display";
import { fighterBox, fighterScale, fighterTraces } from "./fighter-shape";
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
  pressStart: "PRESS START",
};

/** The features the callouts name, in the order they take their turns. */
export const titleFeatures = ["cannon", "missiles", "drones"] as const;
export type TitleFeature = (typeof titleFeatures)[number];
export type TitleRowId = "start" | "options" | "test";

/** The colour, width and strength a line is drawn with. */
export type Ink = {
  color: number;
  width: number;
  opacity: number;
  /** The width of the soft line under it, if it glows. */
  glow?: number;
};
/** One line of a picture: x, y pairs, joined in order. The menus' other screens are drawn with these too. */
export type ArtStroke = Ink & { points: number[] };
export type ArtText = Ink & { text: string; x: number; y: number; height: number; align: TextAlign };
export type TitleStroke = ArtStroke & { part: "grid" | "rule" | "fighter" | "callout" | "box" };
export type TitleText = ArtText & {
  /** Whose label it is, on a menu row's and on a callout's. */
  row?: TitleRowId;
  callout?: TitleFeature;
};
export type TitleState = {
  high: number;
  /** The chosen row. */
  index: number;
  /** Whether the browser is still waiting for a tap or a key before it lets sound play. */
  soundLocked: boolean;
};

export const artColor = {
  cyan: 0x79fff3,
  white: 0xeafffd,
  red: 0xff6f91,
  gold: 0xe9be83,
  purple: 0x8269ce,
};
const centre = playfieldWidth / 2;
export const margin = 24;

// The menu.

/** Tall enough for a thumb: about 60 CSS pixels on the iPad. */
export const rowHeight = 30;
/** How far a row's label stands below its top, how far in it starts, and how large it is. */
export const labelDrop = 9;
export const labelLeft = 38;
export const labelHeight = 12;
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

/** The row under a point, or none. */
export const titleRowAt = (x: number, y: number) => (x < menuReach ? rowAt(titleRows, y) : undefined);

export const rowInk = {
  chosen: { color: artColor.white, width: 1.5, opacity: 1, glow: 4 },
  ready: { color: artColor.cyan, width: 1.2, opacity: 0.8 },
};

/** The box round a chosen row. */
export function rowBox({ y, height }: { y: number; height: number }, left: number, right: number): ArtStroke {
  const foot = y + height;
  const points = [left, y, right, y, right, foot, left, foot, left, y];
  return { points, color: artColor.white, width: 1.2, opacity: 1 };
}

/** The box round the title's chosen row. */
export const titleMenuStrokes = ({ index }: TitleState): TitleStroke[] => [
  { part: "box", ...rowBox(titleRows[index], menuBox.left, menuBox.right) },
];

function menuTexts({ index }: TitleState): TitleText[] {
  return titleRows.map(({ id, y }, i) => {
    const ink = i === index ? rowInk.chosen : rowInk.ready;
    return { text: strings[id], x: labelLeft, y: y + labelDrop, height: labelHeight, align: "left", row: id, ...ink };
  });
}

// The callouts and what they show.

/** How long each callout has its turn. */
export const turnSeconds = 3;
/** A callout is lit and dimmed this often: two and a half blinks a second. */
const shadesPerSecond = 5;
const calloutShade = { lit: 1, dimmed: 0.2, waiting: 0.4 };
const callouts: Record<TitleFeature, { line: number[]; x: number; y: number; align: TextAlign }> = {
  cannon: { line: [184, 176, 236, 150, 336, 150], x: 336, y: 139, align: "right" },
  missiles: { line: [146, 232, 100, 196, 24, 196], x: 24, y: 185, align: "left" },
  drones: { line: [262, 246, 296, 276, 336, 276], x: 336, y: 265, align: "right" },
};

export type TitleTurn = { feature: TitleFeature; into: number; lit: boolean };
/** Whose turn it is at `seconds`, how far into it, and whether its callout is lit. */
export function titleTurn(seconds: number): TitleTurn {
  const inRound = seconds % (titleFeatures.length * turnSeconds);
  const index = Math.floor(inRound / turnSeconds);
  const into = inRound - index * turnSeconds;
  return { feature: titleFeatures[index], into, lit: Math.floor(into * shadesPerSecond) % 2 === 0 };
}

function calloutShadeAt(feature: TitleFeature, seconds: number) {
  const turn = titleTurn(seconds);
  const active = turn.feature === feature;
  const opacity = active ? (turn.lit ? calloutShade.lit : calloutShade.dimmed) : calloutShade.waiting;
  return { active, opacity };
}

const calloutTexts = (seconds: number): TitleText[] =>
  titleFeatures.map((feature) => {
    const { x, y, align } = callouts[feature];
    const { active, opacity } = calloutShadeAt(feature, seconds);
    const ink = { color: active ? artColor.white : artColor.gold, width: 1, opacity };
    return { text: strings[feature], x, y, height: 7, align, callout: feature, ...ink };
  });

/** The lines from the callouts to what they name, at `seconds`. */
export const titleCallouts = (seconds: number): TitleStroke[] =>
  titleFeatures.map((feature) => {
    const { active, opacity } = calloutShadeAt(feature, seconds);
    return {
      part: "callout",
      points: callouts[feature].line,
      color: artColor.gold,
      width: active ? 1.2 : 0.8,
      opacity,
    };
  });

/** The fighter's centre, about which its weapons are shown at `titleZoom` times their size in a flight. */
export const titleShip = { x: centre, y: 226 };

/** Traces drawn about the middle of `box`, moved to `x`, `y` and enlarged. */
const placed = (traces: readonly number[][], box: { w: number; h: number }, scale: number, x: number, y: number) =>
  traces.map((trace) => trace.map((v, i) => (i % 2 ? y + (v - box.h / 2) * scale : x + (v - box.w / 2) * scale)));

// The title's fighter is the one flown, larger and with panel lines, intakes and a cockpit that would blur at
// its size in play. "On the title only, for now" (Edward, 2026-12-31). Like the hull, these are designed nose
// up in a 32-unit box. Those of the right half are drawn on both sides.
const designMiddle = 16;
/** How much larger the title shows the fighter, its drones and its fire than a flight does. */
export const titleZoom = 2;
const titleFighterScale = titleZoom * fighterScale;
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
/** The fighter, which does not move. */
export const titleFighter: readonly TitleStroke[] = [
  ...placed(fighterTraces, fighterBox, titleZoom, titleShip.x, titleShip.y),
  ...placed(
    [...panelLines.bothSides, ...panelLines.bothSides.map(mirrored), ...panelLines.middle],
    designBox,
    titleFighterScale,
    titleShip.x,
    titleShip.y,
  ),
].map((points) => ({ part: "fighter", points, color: artColor.cyan, width: 1.3, opacity: 1, glow: 4 }));

const horizon = 300;
/** The ground's lines across: each is this far down for the square of its place from the horizon. */
const gridSpread = 2.9;
const gridLines = 8;
/** How many lines come over the horizon each second (Edward, 2026-12-31: "scroll towards us"). */
const gridPace = 1.5;
const grid = { part: "grid", color: artColor.purple, width: 0.8, opacity: 0.5 } as const;

/** What never changes behind the title: the ground's lines running to the horizon, and the rules round the name. */
export function titleBackdrop(): TitleStroke[] {
  const rule = { part: "rule", color: artColor.cyan, width: 1, opacity: 0.6 } as const;
  const away = Array.from({ length: 17 }, (_, i) => i - 8);
  return [
    { ...grid, points: [0, horizon, playfieldWidth, horizon] },
    ...away.map((i) => ({ ...grid, points: [centre + i * 14, horizon, centre + i * 62, playfieldHeight] })),
    ...[42, 106].map((y) => ({ ...rule, points: [margin, y, playfieldWidth - margin, y] })),
  ];
}

/** The ground's lines across at `seconds`, coming toward the player and faster the nearer they are. */
export function titleGround(seconds: number): TitleStroke[] {
  const along = (seconds * gridPace) % 1;
  return Array.from({ length: gridLines }, (_, i) => horizon + (i + along) ** 2 * gridSpread)
    .filter((y) => y <= playfieldHeight)
    .map((y) => ({ ...grid, points: [0, y, playfieldWidth, y] }));
}

const plain = { width: 1, opacity: 1 };
/** What the title and every other menu say while the browser holds the sound back. */
export const soundLine: ArtText = {
  ...plain,
  text: strings.sound,
  x: margin,
  y: 438,
  height: 7,
  align: "left",
  color: artColor.gold,
};
const middle = { x: centre, align: "center" } as const;
const nameText: TitleText = {
  ...middle,
  ...plain,
  text: strings.name,
  y: 54,
  height: 40,
  color: artColor.cyan,
  width: 3,
  glow: 8,
};
const highDigits = (high: number) => String(high).padStart(arcadeDisplay.digits, "0");
/** Every line of text on the title at `seconds`. */
export function titleTexts(state: TitleState, seconds: number): TitleText[] {
  const texts: TitleText[] = [
    { ...middle, ...plain, text: strings.high, y: 6, height: 6, color: artColor.red },
    { ...middle, ...plain, text: highDigits(state.high), y: 17, height: 10, color: artColor.white, width: 1.1 },
    nameText,
    { ...middle, ...plain, text: strings.stage, y: 114, height: 7, color: artColor.gold },
    { ...middle, ...plain, text: strings.maker, y: 462, height: 6, color: artColor.red },
    ...calloutTexts(seconds),
    ...menuTexts(state),
  ];
  if (state.soundLocked) texts.push(soundLine);
  return texts;
}

const demoBlink = { on: 0.8, off: 0.4 };
const demoHeight = 14;
/** The line that blinks over attract mode's flights, `seconds` into one. */
export function demoTexts(seconds: number): ArtText[] {
  if (seconds % (demoBlink.on + demoBlink.off) >= demoBlink.on) return [];
  const y = (playfieldHeight - demoHeight) / 2;
  const ink = { color: artColor.white, width: 1.5, opacity: 1, glow: 4 };
  return [{ ...middle, ...ink, text: strings.pressStart, y, height: demoHeight }];
}
