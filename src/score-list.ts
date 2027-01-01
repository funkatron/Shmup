// The high scores as a screen: a heading and a row for each, with its place, its initials and its score
// (Edward, 2027-01-01: "a proper high score list of the top 10 scores"). Attract mode shows it. Plain texts in
// playfield pixels, in the title's inks; src/title-scene.ts draws them.
import { arcadeDisplay } from "./arcade-display";
import type { ScoreEntry } from "./high-score";
import { headingText, type ScreenPicture } from "./menu-screen";
import { artColor, type ArtText, type Ink } from "./title-art";

const strings = { heading: "HI SCORES" };

/** Where the rows stand, and where each of a row's three parts is set: the place and the score end at theirs. */
const rows = { top: 112, pitch: 28, height: 12, place: 92, initials: 120, score: 300 };
const ink = {
  first: { color: artColor.white, width: 1.3, opacity: 1 },
  rest: { color: artColor.cyan, width: 1.2, opacity: 0.9 },
  highlight: { color: artColor.gold, width: 1.5, opacity: 1, glow: 4 },
} satisfies Record<string, Ink>;

/** The list, with the row at `highlight` picked out: the score a flight has just entered. */
export function scoreListPicture(scores: readonly ScoreEntry[], highlight?: number): ScreenPicture {
  const texts: ArtText[] = [headingText(strings.heading)];
  scores.forEach(({ initials, score }, place) => {
    const rowInk = place === highlight ? ink.highlight : place === 0 ? ink.first : ink.rest;
    const line = { ...rowInk, y: rows.top + place * rows.pitch, height: rows.height };
    texts.push(
      { ...line, text: String(place + 1), x: rows.place, align: "right" },
      { ...line, text: initials, x: rows.initials, align: "left" },
      { ...line, text: String(score).padStart(arcadeDisplay.digits, "0"), x: rows.score, align: "right" },
    );
  });
  return { strokes: [], texts };
}
