// The Controls screen: what each button does, on a drawing of the controller in hand (Edward, 2026-12-28: "so that
// you can see what keys to hit"), or a list of the keys or the touch controls when there is none. What a button
// does comes from src/actions.ts, so the drawing follows the game.
import { actionMap, padLayout, type Action, type PadLayout } from "./actions";
import type { MenuRow } from "./menu";
import { menuPicture, screenRows, type ScreenPicture } from "./menu-screen";
import { artColor, labelLeft, margin, type ArtStroke, type ArtText } from "./title-art";
import type { TextAlign } from "./vector-font";

const strings = {
  heading: "CONTROLS",
  back: "BACK",
  steer: "STEER",
  cannon: "CANNON",
  missiles: "MISSILES",
  formation: "FORMATION",
  bomb: "BOMB",
  select: "SELECT - SPEED",
  start: "START - PAUSE",
  speed: "SPEED",
  pause: "PAUSE",
  deck: "SHOW OR HIDE PAD",
  arrows: "ARROWS",
  fire: "FIRE",
  hold: "HOLD SCREEN",
  drag: "DRAG SCREEN",
  pad: "PAD",
  changeSpeed: "CHANGE SPEED",
  stopOrResume: "STOP OR RESUME",
};

/** What the player has in hand. */
export type ControlsKind = "pad" | "keys" | "touch";

/** One button of the drawn controller, what it does, and the letter printed on it where that is known. */
export type DrawnButton = { label: string; x: number; y: number; face: boolean; letter?: string };
type ControlsArt = ScreenPicture & { buttons: DrawnButton[] };

const ink = { color: artColor.cyan, width: 1.3, opacity: 1 };
const leaderInk = { color: artColor.gold, width: 0.8, opacity: 0.7 };
const labelInk = { color: artColor.white, width: 1, opacity: 1 };

// The controller, drawn as a Super Nintendo pad. Faces are listed by position, as actionMap numbers them.
const padMiddle = 180;
/** The right half of its outline, from the middle of the top edge round to the middle of the foot. */
const rightHalf = [180, 184, 276, 184, 300, 194, 312, 218, 306, 250, 284, 268, 250, 268, 226, 256, 180, 256];
const leftHalf = rightHalf.map((v, i) => (i % 2 ? v : 2 * padMiddle - v));
const cross = (() => {
  const { x, y, arm, half } = { x: 108, y: 226, arm: 21, half: 7 };
  const [left, innerLeft, innerRight, right] = [x - arm, x - half, x + half, x + arm];
  const [top, innerTop, innerFoot, foot] = [y - arm, y - half, y + half, y + arm];
  return [
    [innerLeft, top, innerRight, top, innerRight, innerTop, right, innerTop, right, innerFoot, innerRight, innerFoot],
    [innerRight, foot, innerLeft, foot, innerLeft, innerFoot, left, innerFoot, left, innerTop, innerLeft, innerTop],
    [innerLeft, top],
  ].flat();
})();
const faceRadius = 10;
type Spot = { x: number; y: number; label: { x: number; y: number; align: TextAlign }; leader: number[] };
const faceSpots: readonly Spot[] = [
  { x: 252, y: 247, label: { x: 252, y: 300, align: "center" }, leader: [252, 257, 252, 294] },
  { x: 275, y: 226, label: { x: 336, y: 300, align: "right" }, leader: [285, 226, 322, 226, 322, 294] },
  { x: 229, y: 226, label: { x: 218, y: 148, align: "right" }, leader: [222, 219, 200, 197, 200, 162] },
  { x: 252, y: 205, label: { x: 336, y: 148, align: "right" }, leader: [252, 195, 252, 176, 290, 176, 290, 162] },
];
const faceActions = ["cannon", "bomb", "missiles", "formation"] as const satisfies readonly Action[];
/** The letters printed on the face buttons, by position, on the controllers whose layout has been measured. */
const printedLetters: Readonly<Record<PadLayout, readonly string[]>> = {
  letters: ["B", "A", "Y", "X"],
  sn30Mac: ["B", "A", "Y", "X"],
  position: [],
};
const middleButtons = [
  {
    label: strings.select,
    x: 166,
    text: { x: margin, y: 300, align: "left" },
    leader: [166, 237, 166, 282, 72, 282, 72, 294],
  },
  { label: strings.start, x: 194, text: { x: padMiddle, y: 322, align: "center" }, leader: [194, 237, 194, 316] },
] as const;
const middleRow = 232;
const steerLabel = { x: margin, y: 148, leader: [108, 205, 108, 176, 42, 176, 42, 162] };

const octagon = (x: number, y: number, radius: number) =>
  Array.from({ length: 9 }, (_, i) => ((i + 0.5) * Math.PI) / 4).flatMap((turn) => [
    x + radius * Math.cos(turn),
    y + radius * Math.sin(turn),
  ]);

function padArt(id: string | undefined): ControlsArt {
  const letters = printedLetters[padLayout(id)];
  const faces = faceActions.map((action) => {
    const [position] = actionMap[action].pad;
    return { spot: faceSpots[position], label: strings[action], letter: letters[position] as string | undefined };
  });
  const label = (text: string, place: { x: number; y: number; align: TextAlign }): ArtText => ({
    ...labelInk,
    ...place,
    text,
    height: 8,
  });
  const strokes: ArtStroke[] = [
    ...[rightHalf, leftHalf].map((points) => ({ ...ink, points, glow: 4 })),
    { ...ink, points: cross },
    ...faces.map(({ spot }) => ({ ...ink, points: octagon(spot.x, spot.y, faceRadius) })),
    ...middleButtons.map((button) => ({
      ...ink,
      points: [button.x - 8, middleRow + 4, button.x + 6, middleRow - 4],
      width: 4,
    })),
    ...[steerLabel, ...middleButtons, ...faces.map(({ spot }) => spot)].map(({ leader }) => ({
      ...leaderInk,
      points: [...leader],
    })),
  ];
  const texts: ArtText[] = [
    label(strings.steer, { ...steerLabel, align: "left" }),
    ...faces.map((face) => label(face.label, face.spot.label)),
    ...middleButtons.map((button) => label(button.label, button.text)),
    ...faces.flatMap(({ spot, letter }): ArtText[] =>
      letter ? [{ ...ink, text: letter, x: spot.x, y: spot.y - 4.5, height: 9, align: "center" }] : [],
    ),
  ];
  const buttons = [
    ...faces.map(({ spot, label: text, letter }) => ({ label: text, x: spot.x, y: spot.y, face: true, letter })),
    ...middleButtons.map((button) => ({ label: button.label, x: button.x, y: middleRow, face: false })),
  ];
  return { strokes, texts, buttons };
}

/** A key as it is printed, from its KeyboardEvent code. */
const keyNames: Readonly<Record<string, string>> = { Space: "SPACE", Escape: "ESC" };
const keyName = (code: string) => keyNames[code] ?? code.replace("Key", "");
const keysOf = (action: Action) => actionMap[action].keys.map(keyName).join(" ");
/** The letters that steer, in the order they are known by. The arrows are the other key of each direction. */
const steeringLetters = (["up", "left", "down", "right"] as const)
  .map((way) => keyName(actionMap[way].keys[1]))
  .join(" ");

const keyLines: readonly (readonly [string, string])[] = [
  [strings.arrows, strings.steer],
  [steeringLetters, strings.steer],
  [keysOf("cannon"), strings.cannon],
  [keysOf("missiles"), strings.missiles],
  [keysOf("formation"), strings.formation],
  [keysOf("bomb"), strings.bomb],
  [keysOf("gear"), strings.speed],
  [keysOf("pause"), strings.pause],
  [keysOf("controls"), strings.deck],
];
/** The deck's letters, as index.html prints them. */
const touchLines: readonly (readonly [string, string])[] = [
  [strings.hold, strings.fire],
  [strings.drag, strings.steer],
  [strings.pad, strings.steer],
  ["B", strings.cannon],
  ["Y", strings.missiles],
  ["X", strings.formation],
  ["A", strings.bomb],
  [strings.speed, strings.changeSpeed],
  [strings.pause, strings.stopOrResume],
];
const list = { top: 130, pitch: 24, left: labelLeft, right: 168, height: 9 };

function listArt(lines: readonly (readonly [string, string])[]): ControlsArt {
  const texts = lines.flatMap(([control, does], i): ArtText[] => {
    const line = { y: list.top + i * list.pitch, height: list.height, align: "left" } as const;
    return [
      { ...line, ...labelInk, color: artColor.gold, text: control, x: list.left },
      { ...line, ...labelInk, text: does, x: list.right },
    ];
  });
  return { strokes: [], texts, buttons: [] };
}

/** What each control does, drawn for what the player has in hand. `id` is the controller's name. */
export function controlsArt(id: string | undefined, kind: ControlsKind): ControlsArt {
  if (kind === "pad") return padArt(id);
  return listArt(kind === "keys" ? keyLines : touchLines);
}

export const controlsRows: readonly (MenuRow & { id: "back" })[] = [
  { id: "back", label: strings.back, kind: "action" },
];
export const controlsLayout = screenRows(controlsRows.length, 364);

export function controlsPicture(state: {
  id: string | undefined;
  kind: ControlsKind;
  soundLocked: boolean;
}): ScreenPicture {
  const { soundLocked } = state;
  const menu = menuPicture({
    heading: strings.heading,
    rows: controlsRows,
    layout: controlsLayout,
    index: 0,
    soundLocked,
  });
  const art = controlsArt(state.id, state.kind);
  return { strokes: [...art.strokes, ...menu.strokes], texts: [...art.texts, ...menu.texts] };
}
