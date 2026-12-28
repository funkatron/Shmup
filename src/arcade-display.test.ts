import { describe, expect, it } from "vitest";
import {
  arcadeDisplay,
  displayKey,
  displayNotices,
  displayTexts,
  drawDisplay,
  type DisplayState,
  type DisplayText,
} from "./arcade-display";
import { formationHud, formationHudCentres } from "./formation-hud";
import { recordingInk } from "./handlers/test-context";
import { chipColors } from "./pickup-chip";
import { playfieldHeight, playfieldWidth } from "./resolution";
import { hasGlyph, textSegments } from "./vector-font";

const flight: DisplayState = {
  score: 1250,
  high: 50000,
  stage: "Switchyard",
  cannon: 4,
  missiles: 2,
  drones: 3,
  reserves: 0,
  hits: 3,
  demo: false,
};
/** The strokes that trace one line of the display. */
const strokes = ({ text, x, y, height, align }: DisplayText) => textSegments(text, { x, y, height, align });
const texts = (state: Partial<DisplayState> = {}) => displayTexts({ ...flight, ...state }).map(({ text }) => text);

describe("displayTexts", () => {
  it("shows the player's score, the high score, the stage, the hits and the weapon levels", () => {
    expect(texts()).toEqual(["1UP", "HI SCORE", "Switchyard", "001250", "050000", "3", "HITS", "P4", "M2", "D3"]);
  });

  it("letters and colours each weapon level as its pickup chip is drawn", () => {
    const level = (text: string) => displayTexts(flight).find((line) => line.text === text)!.ink.color;
    expect(level("P4")).toBe(chipColors["chip-cannon"]);
    expect(level("M2")).toBe(chipColors["chip-missile"]);
    expect(level("D3")).toBe(chipColors["chip-double"]);
  });

  it("sets a notice centred under the top bar, only while there is one", () => {
    const added = (notice: string) => displayTexts({ ...flight, notice }).filter(({ text }) => !texts().includes(text));
    expect(displayTexts(flight)).toHaveLength(displayTexts({ ...flight, notice: undefined }).length);
    const [notice, ...others] = added("Brace");
    expect(others).toEqual([]);
    expect(notice.align).toBe("center");
    expect(notice.x).toBe(playfieldWidth / 2);
    expect(notice.y).toBeGreaterThan(arcadeDisplay.band.height);
    expect(notice.y + notice.height).toBeLessThan(playfieldHeight / 4);
  });

  it("names a surplus chip's bonus in letters the display can trace", () => {
    expect(displayNotices.bonus(1500)).toBe("BONUS 1500");
    expect([...displayNotices.bonus(1234567890)].filter((char) => char !== " ").every(hasGlyph)).toBe(true);
  });

  it("traces every character of a notice, with a dash where the font has no middle dot", () => {
    const [notice] = displayTexts({ ...flight, notice: "Brace · Steer" }).filter(({ text }) => text.includes("Brace"));
    expect([...notice.text].filter((char) => char !== " ").every(hasGlyph)).toBe(true);
    expect(notice.text).toBe("Brace - Steer");
  });

  it("shows a mark for each life in place of the hits, and the hits when lives are left out", () => {
    expect(texts({ lives: 3 })).toEqual(["1UP", "HI SCORE", "Switchyard", "001250", "050000", "^^^", "P4", "M2", "D3"]);
    expect(texts({ lives: 0 })).not.toContain("HITS");
    expect(texts()).toContain("HITS");
    const [marks] = displayTexts({ ...flight, lives: 5 }).filter(({ text }) => text === "^^^^^");
    expect(marks).toMatchObject({ align: "right", x: playfieldWidth - arcadeDisplay.margin });
  });

  it("shows each drone's health as one pip, then the reserves, clear of the formation strip", () => {
    const shown = texts({ droneHealth: [3, 2, 1], reserves: 5 });
    expect(shown.slice(-2)).toEqual(["D*:'", "+5"]);
    expect(texts({ droneHealth: [] })).toEqual(texts());
    const fullest = displayTexts({
      ...flight,
      cannon: 4,
      missiles: 4,
      drones: 4,
      droneHealth: [3, 3, 3, 3],
      reserves: 5,
    });
    const ends = fullest.slice(-4).flatMap((line) => strokes(line).flatMap(([x1, , x2]) => [x1, x2]));
    const firstIcon = formationHudCentres()[0];
    expect(Math.max(...ends)).toBeLessThan(firstIcon.x - formationHud.box / 2);
  });

  it("marks the demo and adds reserve drones when there are any", () => {
    expect(texts({ demo: true })[0]).toBe("DEMO");
    expect(texts({ reserves: 2 })).toContain("+2");
  });

  it("shows the speed at the bottom right only while there is a gear to show, clear of the formation strip", () => {
    const speedAt = (level?: number) =>
      displayTexts({ ...flight, speed: level }).find(({ text }) => text.startsWith("SPEED"));
    expect(speedAt()).toBeUndefined();
    expect([1, 2, 3].map((level) => speedAt(level)!.text)).toEqual(["SPEED >", "SPEED >>", "SPEED >>>"]);
    const speed = speedAt(3)!;
    expect(speedAt(1)!.x).toBe(speed.x);
    const xs = strokes(speed).flatMap(([x1, , x2]) => [x1, x2]);
    const lastIcon = formationHudCentres().at(-1)!;
    expect(Math.min(...xs)).toBeGreaterThan(lastIcon.x + formationHud.box / 2);
    expect(Math.max(...xs)).toBeLessThanOrEqual(playfieldWidth);
    expect(speed.y).toBeGreaterThan(playfieldHeight / 2);
  });

  it("shows a star for each bomb held, clear of the speed line and the formation strip, and none without", () => {
    const starsOf = (bombs?: number) =>
      displayTexts({ ...flight, speed: 3, bombs }).filter(({ text }) => /^@+$/.test(text));
    expect(starsOf()).toEqual([]);
    expect(starsOf(0)).toEqual([]);
    const [stars] = starsOf(3);
    expect(stars.text).toBe("@@@");
    expect(stars.ink.color).toBe(chipColors["chip-bomb"]);
    const speed = displayTexts({ ...flight, speed: 3 }).find(({ text }) => text.startsWith("SPEED"))!;
    expect(Math.max(...strokes(stars).flatMap(([, y1, , y2]) => [y1, y2]))).toBeLessThan(speed.y);
    const xs = strokes(stars).flatMap(([x1, , x2]) => [x1, x2]);
    const lastIcon = formationHudCentres().at(-1)!;
    expect(Math.min(...xs)).toBeGreaterThan(lastIcon.x + formationHud.box / 2);
    expect(Math.max(...xs)).toBeLessThanOrEqual(playfieldWidth);
  });

  it("keeps every line inside the playfield, even the longest stage title and a long score", () => {
    const state = { ...flight, stage: "MERIDIAN CLEAR", score: 12345678, high: 12345678, hits: 120, reserves: 9 };
    const xs = displayTexts(state)
      .flatMap(strokes)
      .flatMap(([x1, , x2]) => [x1, x2]);
    const ys = displayTexts(state)
      .flatMap(strokes)
      .flatMap(([, y1, , y2]) => [y1, y2]);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...xs)).toBeLessThanOrEqual(playfieldWidth);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(playfieldHeight);
  });

  it("keeps the top bar inside its band and the weapons along the bottom edge", () => {
    const set = displayTexts(flight);
    const top = set.filter(({ text }) => !/^[PMD+]\d/.test(text));
    const bottom = set.filter(({ text }) => /^[PMD+]\d/.test(text));
    for (const { y, height } of top) expect(y + height).toBeLessThanOrEqual(arcadeDisplay.band.height);
    for (const { y, height } of bottom) expect(y + height).toBeCloseTo(playfieldHeight - arcadeDisplay.margin);
  });
});

describe("drawDisplay", () => {
  it("clears, lays the band, then traces every line twice: glow and core", () => {
    const calls: unknown[][] = [];
    drawDisplay(recordingInk(calls), flight);
    expect(calls[0][0]).toBe("ink.clear");
    expect(calls.some(([name]) => name === "ink.fillRect")).toBe(true);
    const count = displayTexts(flight).flatMap(strokes).length;
    // One more line for the band's hairline.
    expect(calls.filter(([name]) => name === "ink.lineBetween")).toHaveLength(2 * count + 1);
  });
});

describe("displayKey", () => {
  it("changes when anything shown changes, and only then", () => {
    expect(displayKey({ ...flight })).toBe(displayKey(flight));
    expect(displayKey({ ...flight, score: 1260 })).not.toBe(displayKey(flight));
    expect(displayKey({ ...flight, drones: 4 })).not.toBe(displayKey(flight));
  });
});
