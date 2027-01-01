// How every menu screen past the title is drawn and tapped: a heading, and rows down the middle with a box round
// the chosen one. A row's value stands at its right between `<` and `>`, and each mark goes at its limit. Plain
// strokes in playfield pixels, in the title's inks (src/title-art.ts); src/title-scene.ts draws them.
import { noPress, rowAt, type MenuPress, type MenuRow } from "./menu";
import { playfieldWidth } from "./resolution";
import {
  artColor,
  labelDrop,
  labelHeight,
  labelLeft,
  margin,
  rowBox,
  rowHeight,
  rowInk,
  soundLine,
  type ArtStroke,
  type ArtText,
} from "./title-art";

const strings = { less: "<", more: ">" };

export type ScreenPicture = { strokes: ArtStroke[]; texts: ArtText[] };
export type RowPlace = { y: number; height: number };

const firstRow = 126;
const rowPitch = 34;
const box = { left: margin, right: playfieldWidth - margin };
/** A value's middle and its two marks; a tap left of the middle steps it down, and right of it, up. */
const value = { left: 182, less: 192, middle: 256, more: 320, height: 10 };

/** Where `count` rows stand, the first at `top`. */
export const screenRows = (count: number, top = firstRow): RowPlace[] =>
  Array.from({ length: count }, (_, i) => ({ y: top + i * rowPitch, height: rowHeight }));

/** The heading every screen carries where the title has the game's name. */
export const headingText = (text: string): ArtText => ({
  text,
  x: playfieldWidth / 2,
  y: 62,
  height: 24,
  align: "center",
  color: artColor.cyan,
  width: 2.2,
  opacity: 1,
  glow: 6,
});

/** A menu's whole picture. `note` is one line to the player under the rows, and `alert` one that something failed. */
export function menuPicture(menu: {
  heading: string;
  rows: readonly MenuRow[];
  layout: readonly RowPlace[];
  index: number;
  note?: string;
  alert?: string;
  soundLocked: boolean;
}): ScreenPicture {
  const { heading, rows, layout, index, note, alert, soundLocked } = menu;
  const drawn = menuRows(rows, layout, index);
  const texts = [headingText(heading), ...drawn.texts];
  const lineAbove = { ...soundLine, y: soundLine.y - 20 };
  if (alert) texts.push({ ...lineAbove, text: alert, color: artColor.red });
  else if (note) texts.push({ ...lineAbove, text: note });
  if (soundLocked) texts.push(soundLine);
  return { strokes: drawn.strokes, texts };
}

/** The rows alone, with the box round the one at `index`. */
export const menuRows = (rows: readonly MenuRow[], layout: readonly RowPlace[], index: number): ScreenPicture => ({
  strokes: [rowBox(layout[index], box.left, box.right)],
  texts: rows.flatMap((row, i) => rowTexts(row, layout[i], i === index)),
});

function rowTexts(row: MenuRow, { y }: RowPlace, chosen: boolean): ArtText[] {
  const ink = chosen ? rowInk.chosen : rowInk.ready;
  const line = { ...ink, y: y + labelDrop };
  const label: ArtText = { ...line, text: row.label, x: labelLeft, height: labelHeight, align: "left" };
  if (row.kind === "action") return [label];
  const set = (text: string, x: number): ArtText => ({ ...line, text, x, height: value.height, align: "center" });
  const texts = [label, set(row.value, value.middle)];
  if (!row.atMin) texts.push(set(strings.less, value.less));
  if (!row.atMax) texts.push(set(strings.more, value.more));
  return texts;
}

/** What a tap does: the row it lands on, and the press it stands for there. None between rows or beside them. */
export function menuTap(
  rows: readonly MenuRow[],
  layout: readonly RowPlace[],
  { x, y }: { x: number; y: number },
): { index: number; press: MenuPress } | undefined {
  const index = x >= box.left && x <= box.right ? rowAt(layout, y) : undefined;
  if (index === undefined) return undefined;
  if (rows[index].kind === "action") return { index, press: { ...noPress, confirm: true } };
  const onValue = x >= value.left;
  return { index, press: { ...noPress, left: onValue && x < value.middle, right: onValue && x >= value.middle } };
}
