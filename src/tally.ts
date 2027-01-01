// What a flight comes to, over the playfield once it has ended: a few lines, one after another, and then the
// choices (M3, piece 9). The long report stays behind Details (Edward, 2026-12-31: "Keep it behind a Details
// choice"). Plain strokes and rows; src/main.ts draws them and does what is chosen.
import { arcadeDisplay } from "./arcade-display";
import type { MenuRow } from "./menu";
import { headingText, menuRows, screenRows, type ScreenPicture } from "./menu-screen";
import { playfieldWidth } from "./resolution";
import type { FlightStats } from "./run-state";
import type { RunEnd } from "./survival";
import { artColor, labelLeft, type ArtText } from "./title-art";

const strings = {
  heading: { lost: "GAME OVER", cleared: "STAGE CLEAR" } satisfies Record<RunEnd, string>,
  score: "SCORE",
  lifeBonus: "LIFE BONUS",
  destroyed: "DESTROYED",
  accuracy: "ACCURACY",
  continues: "CONTINUES",
  newHigh: "NEW HI SCORE",
  rank: "RANK",
  noShots: "-",
  continue: "CONTINUE",
  again: "PLAY AGAIN",
  link: "FLY AGAIN",
  title: "TITLE",
  details: "DETAILS",
};

export type TallyResult = {
  end: RunEnd;
  score: number;
  stats: Pick<FlightStats, "kills" | "fired" | "hits">;
  /** What the lives left were worth, on a clear. */
  lifeBonus: number;
  continuesUsed: number;
  /** The flight's place in the high scores, from 0, if it made one. */
  rank?: number;
};
export type TallyLine = { label: string; value: string };

export function tallyLines({ score, stats, lifeBonus, continuesUsed, rank }: TallyResult): TallyLine[] {
  const accuracy = stats.fired ? `${Math.round((100 * stats.hits) / stats.fired)}%` : strings.noShots;
  return [
    { label: strings.score, value: String(score).padStart(arcadeDisplay.digits, "0") },
    ...(lifeBonus ? [{ label: strings.lifeBonus, value: String(lifeBonus) }] : []),
    { label: strings.destroyed, value: String(stats.kills) },
    { label: strings.accuracy, value: accuracy },
    ...(continuesUsed ? [{ label: strings.continues, value: String(continuesUsed) }] : []),
    ...(rank === 0 ? [{ label: strings.newHigh, value: "" }] : []),
    ...(rank ? [{ label: strings.rank, value: String(rank + 1) }] : []),
  ];
}

/** `again` flies from the start of the route; `link` opens the playtest link again. */
export type TallyChoice = "continue" | "again" | "link" | "title" | "details";

/** What can be chosen, the likeliest first. A playtest link's flight leads back to the link and not to the title. */
export function tallyChoices(
  end: RunEnd,
  mayContinue: boolean,
  fromLink: boolean,
): readonly (MenuRow & { id: TallyChoice })[] {
  const ids: TallyChoice[] = [
    ...(end === "lost" && mayContinue ? (["continue"] as const) : []),
    ...(fromLink ? (["link"] as const) : (["again", "title"] as const)),
    "details",
  ];
  return ids.map((id) => ({ id, label: strings[id], kind: "action" }));
}

/** Seconds from one line to the next. */
const lineSeconds = 0.25;
export const linesShown = (seconds: number) => Math.floor(seconds / lineSeconds) + 1;
/** When every line is in and the choices come. */
export const tallySeconds = (lines: readonly TallyLine[]) => lines.length * lineSeconds;

const list = { top: 112, pitch: 20, height: 10 };
const choicesTop = 246;
export const tallyLayout = (choices: readonly MenuRow[]) => screenRows(choices.length, choicesTop);

/** The tally as it stands `seconds` after it came up, with the choice at `index` in focus. */
export function tallyPicture(state: {
  end: RunEnd;
  lines: readonly TallyLine[];
  choices: readonly MenuRow[];
  index: number;
  seconds: number;
}): ScreenPicture {
  const { end, lines, choices, index, seconds } = state;
  const texts = [headingText(strings.heading[end])];
  lines.slice(0, linesShown(seconds)).forEach(({ label, value }, i) => {
    const line = { y: list.top + i * list.pitch, height: list.height, width: 1.1, opacity: 1 };
    const alone = !value;
    texts.push({ ...line, text: label, x: labelLeft, align: "left", color: alone ? artColor.red : artColor.gold });
    if (!alone)
      texts.push({ ...line, text: value, x: playfieldWidth - labelLeft, align: "right", color: artColor.white });
  });
  if (seconds < tallySeconds(lines)) return { strokes: [], texts };
  const menu = menuRows(choices, tallyLayout(choices), index);
  return { strokes: menu.strokes, texts: [...texts, ...menu.texts] satisfies ArtText[] };
}
