// The arcade display traced into the playfield (Edward, 2026-12-19): a top bar with the player's
// score, the high score, the stage and the hits taken, over a dark band, and the weapon levels along
// the bottom-left edge in the pickup chips' colours. The gear flown is at the bottom right, with
// a star above it for each super bomb held. Lettering is src/vector-font.ts; the game keeps
// the numbers and redraws the display when they change (src/main.ts).
import type Phaser from "phaser";
import { chipColors } from "./pickup-chip";
import { playfieldHeight, playfieldWidth } from "./resolution";
import { textSegments, textWidth, type TextAlign } from "./vector-font";

/** What the display shows. */
export type DisplayState = {
  score: number;
  high: number;
  stage: string;
  cannon: number;
  missiles: number;
  drones: number;
  reserves: number;
  /** Super bombs held; left out in the demo, which fires none. */
  bombs?: number;
  hits: number;
  /** Lives left, shown in place of the hits; left out on a flight where hits cost nothing. */
  lives?: number;
  /** Each flying drone's hit points left, in fly order. */
  droneHealth?: readonly number[];
  demo: boolean;
  /** The gear flown, from 1 up, unless it is the demo (src/speed-control.ts). */
  speed?: number;
  /** A line for the pilot, centred under the top bar, such as the valley fly-in's. */
  notice?: string;
};

const strings = {
  player: "1UP",
  demo: "DEMO",
  high: "HI SCORE",
  hits: "HITS",
  // The weapon letters are the pickup chips' (src/pickup-chip.ts).
  cannon: "P",
  missiles: "M",
  drones: "D",
  speed: (level: number) => `SPEED ${">".repeat(level)}`,
};
/** Notices the flight shows under the top bar. */
export const displayNotices = {
  lifeLost: "LIFE LOST",
  gameOver: "GAME OVER",
  extend: "EXTRA LIFE",
  shield: "SHIELD",
  bonus: (points: number) => `BONUS ${points}`,
};
const lifeMark = "^";
const bombMark = "@";
/** One pip for each flying drone, by the hit points it has left: 3, 2 and 1. Three pips each would run under the formation strip. */
const dronePip: Readonly<Record<number, string>> = { 3: "*", 2: ":", 1: "'" };

/** The vector font has no middle dot, so a notice's separator is traced as a dash. */
const noticeSeparators = /·/g;

/** Colours: labels in arcade red, numbers white-hot over a cyan glow, the stage in the header's gold. */
const ink = {
  label: { color: 0xff6f91, glow: 0xff6f91 },
  number: { color: 0xeafffd, glow: 0x79fff3 },
  stage: { color: 0xe9be83, glow: 0xe9be83 },
  cannon: { color: chipColors["chip-cannon"], glow: chipColors["chip-cannon"] },
  missiles: { color: chipColors["chip-missile"], glow: chipColors["chip-missile"] },
  drones: { color: chipColors["chip-double"], glow: chipColors["chip-double"] },
  bombs: { color: chipColors["chip-bomb"], glow: chipColors["chip-bomb"] },
};
type Ink = (typeof ink)[keyof typeof ink];

export const arcadeDisplay = {
  /** Space between the display and the playfield's edges. */
  margin: 8,
  /** The dark band under the top bar, its height, and the hairline along its foot. */
  band: { height: 30, color: 0x02060a, alpha: 0.55, rule: 0x79fff3, ruleAlpha: 0.35 },
  /** The label row and the number row of the top bar: their tops and letter heights. */
  labels: { y: 5, height: 6 },
  numbers: { y: 15, height: 10 },
  /** The weapon row along the bottom edge, and the gap between its entries. */
  weapons: { height: 8, gap: 8 },
  /** The bombs held: their height, and how far their row sits above the speed line. */
  bombs: { height: 13, rise: 6 },
  /** A notice: how far its top sits under the band, and its letter height. */
  notice: { drop: 14, height: 8 },
  /** The fastest speed level, which the speed line leaves room for. */
  topSpeed: 3,
  /** Score digits, with leading zeros. */
  digits: 6,
  glow: { width: 2.6, alpha: 0.22 },
  core: { width: 1.1, alpha: 1 },
  depth: 15,
};

/** A line of the display, as set. */
export type DisplayText = { text: string; x: number; y: number; height: number; align: TextAlign; ink: Ink };

const padded = (value: number) => String(Math.max(0, Math.floor(value))).padStart(arcadeDisplay.digits, "0");

/** Every line of text on the display for `state`, where each is set. */
export function displayTexts(state: DisplayState): DisplayText[] {
  const { margin, labels, numbers, weapons } = arcadeDisplay;
  const left = margin,
    right = playfieldWidth - margin,
    centre = playfieldWidth / 2;
  const hits = String(Math.max(0, state.hits));
  const texts: DisplayText[] = [
    { text: state.demo ? strings.demo : strings.player, x: left, ...labels, align: "left", ink: ink.label },
    { text: strings.high, x: centre, ...labels, align: "center", ink: ink.label },
    { text: state.stage, x: right, ...labels, align: "right", ink: ink.stage },
    { text: padded(state.score), x: left, ...numbers, align: "left", ink: ink.number },
    { text: padded(state.high), x: centre, ...numbers, align: "center", ink: ink.number },
  ];
  if (state.lives !== undefined) {
    // A mark for each life, with no label: the marks are fighters.
    const marks = lifeMark.repeat(Math.max(0, state.lives));
    if (marks) texts.push({ text: marks, x: right, ...numbers, align: "right", ink: ink.number });
  } else {
    texts.push(
      { text: hits, x: right, ...numbers, align: "right", ink: ink.number },
      {
        text: strings.hits,
        x: right - textWidth(hits, numbers.height) - labels.height,
        // The label sits on the number's baseline.
        y: numbers.y + numbers.height - labels.height,
        height: labels.height,
        align: "right",
        ink: ink.label,
      },
    );
  }
  if (state.notice) {
    texts.push({
      text: state.notice.replace(noticeSeparators, "-"),
      x: centre,
      y: arcadeDisplay.band.height + arcadeDisplay.notice.drop,
      height: arcadeDisplay.notice.height,
      align: "center",
      ink: ink.stage,
    });
  }
  const levels: [string, Ink][] = [
    [strings.cannon + state.cannon, ink.cannon],
    [strings.missiles + state.missiles, ink.missiles],
  ];
  // The pips count the drones, so they stand in for the number; with none flying it reads D0.
  const health = (state.droneHealth ?? []).map((hp) => dronePip[hp] ?? dronePip[1]).join("");
  levels.push([strings.drones + (health || state.drones), ink.drones]);
  if (state.reserves > 0) levels.push(["+" + state.reserves, ink.drones]);
  let x = left;
  const y = playfieldHeight - margin - weapons.height;
  for (const [text, levelInk] of levels) {
    texts.push({ text, x, y, height: weapons.height, align: "left", ink: levelInk });
    x += textWidth(text, weapons.height) + weapons.gap;
  }
  if (state.speed !== undefined) {
    const text = strings.speed(state.speed);
    // Set from where the longest line would start, so only the chevrons change and nothing slides.
    const start = right - textWidth(strings.speed(arcadeDisplay.topSpeed), weapons.height);
    texts.push({ text, x: start, y, height: weapons.height, align: "left", ink: ink.number });
  }
  if (state.bombs) {
    texts.push({
      text: bombMark.repeat(state.bombs),
      x: right,
      y: y - arcadeDisplay.bombs.rise - arcadeDisplay.bombs.height,
      height: arcadeDisplay.bombs.height,
      align: "right",
      ink: ink.bombs,
    });
  }
  return texts;
}

/** A key that changes whenever the display would look different, so it is redrawn only then. */
export const displayKey = (state: DisplayState) => JSON.stringify(state);

/** Redraws the whole display on `graphics`: the band, then each line's glow and its core. */
export function drawDisplay(graphics: Phaser.GameObjects.Graphics, state: DisplayState) {
  const { band, glow, core } = arcadeDisplay;
  graphics.clear();
  graphics.fillStyle(band.color, band.alpha);
  graphics.fillRect(0, 0, playfieldWidth, band.height);
  graphics.lineStyle(1, band.rule, band.ruleAlpha);
  graphics.lineBetween(0, band.height, playfieldWidth, band.height);
  for (const { text, ink: textInk, ...setting } of displayTexts(state)) {
    const segments = textSegments(text, setting);
    for (const [width, color, alpha] of [
      [glow.width, textInk.glow, glow.alpha],
      [core.width, textInk.color, core.alpha],
    ]) {
      graphics.lineStyle(width, color, alpha);
      for (const [x1, y1, x2, y2] of segments) graphics.lineBetween(x1, y1, x2, y2);
    }
  }
}
