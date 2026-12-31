import { describe, expect, it } from "vitest";
import { playfieldHeight, playfieldWidth } from "./resolution";
import {
  titleFeatures,
  titleMenuStrokes,
  titleRowAt,
  titleRows,
  titleScene,
  titleTexts,
  type TitleState,
  type TitleText,
} from "./title-art";
import { hasGlyph, textWidth } from "./vector-font";

const state: TitleState = { high: 228050, index: 0, soundLocked: false };
/** How long each callout has the stage. */
const turn = 3;
const everyMoment = Array.from({ length: 90 }, (_, i) => i / 10);

const partsAt = (seconds: number) => new Set(titleScene(seconds).map((stroke) => stroke.part));
/** The labels drawn in a colour none of the others share. */
const pickedOut = (labels: TitleText[]) =>
  labels.filter((label) => labels.filter(({ color }) => color === label.color).length === 1);
const leftEdge = ({ text, x, height, align }: { text: string; x: number; height: number; align: string }) =>
  align === "left" ? x : align === "center" ? x - textWidth(text, height) / 2 : x - textWidth(text, height);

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

describe("the title's picture", () => {
  it.each([
    ["cannon", 0.5, "bolt"],
    ["missiles", turn + 1, "missile"],
    ["drones", 2 * turn + 1.5, "beam"],
  ] as const)("shows the %s in action while its callout has its turn", (feature, seconds, part) => {
    const fire = ["bolt", "missile", "beam"] as const;
    for (const other of fire) expect(partsAt(seconds).has(other)).toBe(other === part);
    expect(titleFeatures[Math.floor(seconds / turn)]).toBe(feature);
    const callouts = titleTexts(state, seconds).filter((text) => text.callout);
    expect(pickedOut(callouts).map(({ callout }) => callout)).toEqual([feature]);
  });

  it("blinks the callout whose turn it is, under three times a second, and holds the others", () => {
    for (const [index, feature] of titleFeatures.entries()) {
      const frames = Array.from({ length: turn * 60 }, (_, i) => index * turn + (i + 0.5) / 60);
      const shades = (name: string) =>
        frames.map((seconds) => titleTexts(state, seconds).find(({ callout }) => callout === name)!.opacity);
      const own = shades(feature);
      const flashes = own.filter((shade, i) => i > 0 && shade > own[i - 1]).length;
      expect(flashes).toBeGreaterThanOrEqual(3);
      expect(flashes / turn).toBeLessThanOrEqual(3);
      for (const other of titleFeatures.filter((name) => name !== feature)) expect(new Set(shades(other)).size).toBe(1);
    }
  });

  it("repeats from the start after every callout has had its turn", () => {
    const round = titleFeatures.length * turn;
    expect(titleScene(round + 1.25)).toEqual(titleScene(1.25));
  });

  it("has the fighter and four drones at every moment, all on the playfield, and no broken numbers", () => {
    for (const seconds of everyMoment) {
      const strokes = titleScene(seconds);
      expect(strokes.some(({ part }) => part === "fighter")).toBe(true);
      expect(new Set(strokes.filter(({ part }) => part === "drone").map(({ drone }) => drone)).size).toBe(4);
      for (const { points } of strokes)
        points.forEach((value, i) => {
          expect(value).toBeGreaterThanOrEqual(0);
          expect(value).toBeLessThanOrEqual(i % 2 ? playfieldHeight : playfieldWidth);
        });
    }
  });

  it("keeps the fire below the words over it", () => {
    const words = titleTexts(state, 0).filter(({ callout, row }) => !callout && !row);
    const lowest = Math.max(...words.filter(({ y }) => y < 200).map(({ y, height }) => y + height));
    for (const seconds of everyMoment)
      for (const { part, points } of titleScene(seconds))
        if (part === "bolt" || part === "missile" || part === "beam")
          for (let i = 1; i < points.length; i += 2) expect(points[i]).toBeGreaterThan(lowest);
  });
});
