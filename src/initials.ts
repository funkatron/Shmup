// Three initials for a flight that made the high scores (Edward, 2027-01-01: "allow entering 3 characters for high
// scores. As attribution."): given by controller, keys or taps, and then the list with the flight's own row picked
// out. Plain functions and plain strokes; src/main.ts draws them and saves what was given.
import { arcadeDisplay } from "./arcade-display";
import { areInitials, defaultInitials, initialsSet, type ScoreEntry } from "./high-score";
import type { MenuPress } from "./menu";
import type { MenuInput, Tap } from "./menu-reader";
import { headingText, type ScreenPicture } from "./menu-screen";
import { playfieldWidth } from "./resolution";
import { scoreListPicture } from "./score-list";
import { artColor, labelDrop, labelHeight, labelLeft, rowBox, rowInk, type ArtStroke, type ArtText } from "./title-art";

const strings = { heading: "YOUR INITIALS", rank: "RANK", score: "SCORE", ok: "OK" };

type Slot = 0 | 1 | 2;
/** The three letters, the one in hand, and whether they are given. */
export type InitialsEntry = { letters: [string, string, string]; slot: Slot; done: boolean };

const lastSlot: Slot = 2;
const slotAfter = (slot: Slot) => Math.min(lastSlot, slot + 1) as Slot;
const slotBefore = (slot: Slot) => Math.max(0, slot - 1) as Slot;

/** The entry as it opens, on the initials given last, or on the default when there are none that can be used. */
export const startEntry = (last: string | null): InitialsEntry => ({
  letters: [...(areInitials(last) ? last : defaultInitials)] as InitialsEntry["letters"],
  slot: 0,
  done: false,
});

const withLetter = (entry: InitialsEntry, letter: string): InitialsEntry => ({
  ...entry,
  letters: entry.letters.map((was, slot) => (slot === entry.slot ? letter : was)) as InitialsEntry["letters"],
});

/** Moves the letter in hand `by` places through the set, round from either end to the other. */
function turnLetter(entry: InitialsEntry, by: number): InitialsEntry {
  const place = initialsSet.indexOf(entry.letters[entry.slot]) + by;
  return withLetter(entry, initialsSet.at(place % initialsSet.length)!);
}

/** Applies one frame's buttons. A diagonal turns the letter and keeps to it, as a thumb rolls on a D-pad. */
export function stepEntry(entry: InitialsEntry, press: MenuPress): InitialsEntry {
  const turn = Number(press.up) - Number(press.down);
  if (turn) return turnLetter(entry, turn);
  if (press.back || press.left) return { ...entry, slot: slotBefore(entry.slot) };
  if (press.confirm && entry.slot === lastSlot) return { ...entry, done: true };
  if (press.confirm || press.right) return { ...entry, slot: slotAfter(entry.slot) };
  return entry;
}

/** Types `key`, a KeyboardEvent.key, as the letter in hand and moves on; one that initials cannot hold does nothing. */
export function typeLetter(entry: InitialsEntry, key: string): InitialsEntry {
  const letter = key.toUpperCase();
  if (letter.length !== 1 || !initialsSet.includes(letter)) return entry;
  return { ...withLetter(entry, letter), slot: slotAfter(entry.slot) };
}

const letterHeight = 40;
const areaWidth = 60;
/** Each letter's middle, and the three areas down it: a tap steps it up, picks it or steps it down. */
export const letterSlots = {
  xs: [120, 180, 240],
  up: { y: 160, height: 44 },
  letter: { y: 204, height: letterHeight },
  down: { y: 244, height: 50 },
} as const;
const okBox = { y: 314, height: 30, left: 130, right: 230 };
const isWithin = ({ y, height }: { y: number; height: number }, at: number) => at >= y && at < y + height;

/** What a tap does: a step on a letter (0 only picks it), or the finish. None beside them. */
export function entryTap({ x, y }: Tap): { slot: Slot; step: -1 | 0 | 1 } | "ok" | undefined {
  if (isWithin(okBox, y) && x >= okBox.left && x <= okBox.right) return "ok";
  const slot = letterSlots.xs.findIndex((middle) => Math.abs(x - middle) < areaWidth / 2);
  if (slot < 0) return undefined;
  const at = slot as Slot;
  if (isWithin(letterSlots.up, y)) return { slot: at, step: 1 };
  if (isWithin(letterSlots.letter, y)) return { slot: at, step: 0 };
  return isWithin(letterSlots.down, y) ? { slot: at, step: -1 } : undefined;
}

function tapEntry(entry: InitialsEntry, tap: Tap): InitialsEntry {
  const tapped = entryTap(tap);
  if (!tapped) return entry;
  if (tapped === "ok") return { ...entry, done: true };
  return turnLetter({ ...entry, slot: tapped.slot }, tapped.step);
}

/** The line under the letter in hand is lit for this much of each blink. */
const blink = { seconds: 0.6, lit: 0.4 };
const underline = { y: 250, half: 13 };
const chevron = { half: 9, rise: 8, above: 190, below: 268 };

/** The marks about the letter in hand: a chevron above it and one below, and a blinking line under it. */
function slotMarks(x: number, seconds: number): ArtStroke[] {
  const pointing = (y: number, rise: number): ArtStroke => ({
    ...rowInk.chosen,
    points: [x - chevron.half, y, x, y + rise, x + chevron.half, y],
  });
  const marks = [pointing(chevron.above, -chevron.rise), pointing(chevron.below, chevron.rise)];
  if (seconds % blink.seconds < blink.lit)
    marks.push({ ...rowInk.chosen, points: [x - underline.half, underline.y, x + underline.half, underline.y] });
  return marks;
}

/** The entry as it stands `seconds` after it came up. `rank` counts from 0. A blank shows as no letter at all. */
export function entryPicture(entry: InitialsEntry, score: number, rank: number, seconds: number): ScreenPicture {
  const { letters, slot } = entry;
  const line = { height: 10, width: 1.1, opacity: 1 };
  const fact = (y: number, label: string, value: string): ArtText[] => [
    { ...line, y, text: label, x: labelLeft, align: "left", color: artColor.gold },
    { ...line, y, text: value, x: playfieldWidth - labelLeft, align: "right", color: artColor.white },
  ];
  const texts: ArtText[] = [
    headingText(strings.heading),
    ...fact(108, strings.rank, String(rank + 1)),
    ...fact(128, strings.score, String(score).padStart(arcadeDisplay.digits, "0")),
    ...letters.map((text, i): ArtText => {
      const ink = i === slot ? rowInk.chosen : rowInk.ready;
      return { ...ink, text, x: letterSlots.xs[i], y: letterSlots.letter.y, height: letterHeight, align: "center" };
    }),
    {
      // Lit on the third letter, where the next press finishes.
      ...(slot === lastSlot ? rowInk.chosen : rowInk.ready),
      text: strings.ok,
      x: playfieldWidth / 2,
      y: okBox.y + labelDrop,
      height: labelHeight,
      align: "center",
    },
  ];
  const box = rowBox(okBox, okBox.left, okBox.right);
  return { strokes: [...slotMarks(letterSlots.xs[slot], seconds), box], texts };
}

/** How long the list shows with the flight's own row picked out, unless a press ends it. */
export const listSeconds = 6;

/** What a frame came to: the initials were given, and the list is up; or the list was put away. */
export type InitialsStep = "named" | "closed" | undefined;

/** The two screens between a tally's lines and its choices, for a flight that made the high scores. */
export class InitialsScreens {
  private seconds = 0;

  constructor(
    private entry: InitialsEntry,
    private readonly score: number,
    /** The flight's place in the list, from 0. */
    readonly rank: number,
  ) {}

  get initials() {
    return this.entry.letters.join("");
  }

  /** Applies one frame's typing, and then its buttons or a tap in their place. */
  step({ press, tap, typed }: MenuInput, seconds: number): InitialsStep {
    this.seconds += seconds;
    if (this.entry.done) {
      const pressed = Boolean(tap) || Object.values(press).some(Boolean);
      return pressed || this.seconds >= listSeconds ? "closed" : undefined;
    }
    const written = typed.reduce(typeLetter, this.entry);
    this.entry = tap ? tapEntry(written, tap) : stepEntry(written, press);
    if (!this.entry.done) return undefined;
    this.seconds = 0;
    return "named";
  }

  /** `scores` is the list as it stands, for its own screen. */
  picture(scores: readonly ScoreEntry[]): ScreenPicture {
    if (this.entry.done) return scoreListPicture(scores, this.rank);
    return entryPicture(this.entry, this.score, this.rank, this.seconds);
  }
}
