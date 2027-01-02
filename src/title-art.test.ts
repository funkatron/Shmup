import { describe, expect, it } from "vitest";
import { playfieldHeight, playfieldWidth } from "./resolution";
import {
  demoTexts,
  titleFeatures,
  titleGround,
  titleMenuStrokes,
  titleRowAt,
  titleRows,
  titleTexts,
  titleTurn,
  turnSeconds,
  type TitleState,
  type TitleText,
} from "./title-art";
import { hasGlyph, textWidth } from "./vector-font";

const state: TitleState = { high: 228050, index: 0, soundLocked: false };
const everyMoment = Array.from({ length: 90 }, (_, i) => i / 10);

/** The labels drawn in a colour none of the others share. */
const pickedOut = (labels: TitleText[]) =>
  labels.filter((label) => labels.filter(({ color }) => color === label.color).length === 1);
const leftEdge = ({ text, x, height, align }: { text: string; x: number; height: number; align: string }) =>
  align === "left" ? x : align === "center" ? x - textWidth(text, height) / 2 : x - textWidth(text, height);

describe("the demo's lettering", () => {
  const blink = Array.from({ length: 24 }, (_, i) => demoTexts(i / 10 + 0.05));

  it("blinks: 0.8 s on and 0.4 s off", () => {
    const shown = blink.map((texts) => texts.length > 0);
    const turn = [...Array<boolean>(8).fill(true), ...Array<boolean>(4).fill(false)];
    expect(shown).toEqual([...turn, ...turn]);
  });

  it("can be drawn by the font", () => {
    for (const { text } of blink.flat())
      for (const char of text.replaceAll(" ", "")) expect(hasGlyph(char), char).toBe(true);
  });
});

describe("the title's lettering", () => {
  const texts = everyMoment.flatMap((seconds) =>
    titleRows.flatMap((_, index) => titleTexts({ ...state, index, soundLocked: true }, seconds)),
  );

  it("uses only characters the font can draw", () => {
    for (const { text } of texts)
      for (const char of text.replaceAll(" ", "")) expect(hasGlyph(char), `"${char}" in "${text}"`).toBe(true);
  });

  it("stays clear of the playfield's edges", () => {
    for (const setting of texts) {
      const left = leftEdge(setting);
      expect(left, setting.text).toBeGreaterThanOrEqual(8);
      expect(left + textWidth(setting.text, setting.height), setting.text).toBeLessThanOrEqual(playfieldWidth - 8);
      expect(setting.y + setting.height).toBeLessThanOrEqual(playfieldHeight - 8);
    }
  });

  it("shows the high score with the flight display's leading zeros", () => {
    const shown = (high: number) => titleTexts({ ...state, high }, 0).map(({ text }) => text);
    expect(shown(228050)).toContain("228050");
    expect(shown(0)).toContain("000000");
  });

  it("asks for a tap or a key only while the sound is locked", () => {
    const asks = (soundLocked: boolean) => titleTexts({ ...state, soundLocked }, 0).length;
    expect(asks(true)).toBe(asks(false) + 1);
  });
});

describe("the title's menu", () => {
  it("draws only the chosen row bright, with the box round it", () => {
    titleRows.forEach((row, index) => {
      const strokes = titleMenuStrokes({ ...state, index });
      const box = strokes.filter((stroke) => stroke.part === "box");
      expect(box).toHaveLength(1);
      const heights = box[0].points.filter((_, i) => i % 2);
      expect(Math.min(...heights)).toBe(row.y);
      expect(Math.max(...heights)).toBe(row.y + row.height);
      const labels = titleTexts({ ...state, index }, 0).filter(({ row: id }) => id);
      expect(pickedOut(labels).map(({ row: id }) => id)).toEqual([row.id]);
    });
  });

  it("has rows tall enough to tap and none overlapping", () => {
    titleRows.forEach((row, i) => {
      expect(row.height).toBeGreaterThanOrEqual(22);
      if (i) expect(row.y).toBeGreaterThanOrEqual(titleRows[i - 1].y + titleRows[i - 1].height);
    });
  });

  it("finds the row under a tap, and none beside the menu or between rows", () => {
    titleRows.forEach((row, index) => expect(titleRowAt(40, row.y + row.height / 2)).toBe(index));
    expect(titleRowAt(300, titleRows[0].y + 5)).toBeUndefined();
    expect(titleRowAt(40, titleRows[0].y - 5)).toBeUndefined();
  });
});

describe("the title's callouts", () => {
  it("give each feature its turn, with only its own callout picked out", () => {
    titleFeatures.forEach((feature, index) => {
      for (const into of [0.01, 1.5, 2.99]) {
        const seconds = index * turnSeconds + into;
        expect(titleTurn(seconds).feature).toBe(feature);
        const callouts = titleTexts(state, seconds).filter((text) => text.callout);
        expect(pickedOut(callouts).map(({ callout }) => callout)).toEqual([feature]);
      }
    });
  });

  it("start again after every callout has had its turn", () => {
    expect(titleTurn(titleFeatures.length * turnSeconds + 0.5).feature).toBe(titleFeatures[0]);
  });

  it("blink the one whose turn it is, under three times a second, and hold the others", () => {
    for (const [index, feature] of titleFeatures.entries()) {
      const frames = Array.from({ length: turnSeconds * 60 }, (_, i) => index * turnSeconds + (i + 0.5) / 60);
      const shades = (name: string) =>
        frames.map((seconds) => titleTexts(state, seconds).find(({ callout }) => callout === name)!.opacity);
      const own = shades(feature);
      const flashes = own.filter((shade, i) => i > 0 && shade > own[i - 1]).length;
      expect(flashes).toBeGreaterThanOrEqual(3);
      expect(flashes / turnSeconds).toBeLessThanOrEqual(3);
      for (const other of titleFeatures.filter((name) => name !== feature)) expect(new Set(shades(other)).size).toBe(1);
    }
  });
});

describe("the title's ground", () => {
  const heights = (seconds: number) => titleGround(seconds).map(({ points }) => points[1]);

  it("comes toward the player, faster the nearer it is, and never jumps", () => {
    for (let i = 0; i < 300; i++) {
      const before = heights(i / 60);
      const after = heights((i + 1) / 60);
      // Each line's nearest one below it a frame later: a small way on, or off the foot of the screen.
      const moved = before.map((y) => Math.min(...after.filter((next) => next > y)) - y).filter(Number.isFinite);
      expect(moved.length).toBeGreaterThanOrEqual(before.length - 1);
      moved.forEach((step, line) => {
        expect(step).toBeGreaterThan(0);
        expect(step).toBeLessThan(2);
        if (line) expect(step).toBeGreaterThan(moved[line - 1]);
      });
    }
  });

  it("stays between the horizon and the foot of the playfield", () => {
    for (const seconds of everyMoment)
      for (const y of heights(seconds)) {
        expect(y).toBeGreaterThanOrEqual(300);
        expect(y).toBeLessThanOrEqual(playfieldHeight);
      }
  });
});
