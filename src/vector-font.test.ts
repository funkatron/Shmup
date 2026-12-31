import { describe, expect, it } from "vitest";
import { hasGlyph, textSegments, textWidth } from "./vector-font";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+->^*:'";
const bounds = (segments: readonly (readonly number[])[]) => {
  const xs = segments.flatMap(([x1, , x2]) => [x1, x2]),
    ys = segments.flatMap(([, y1, , y2]) => [y1, y2]);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};

describe("vector font", () => {
  it("draws every capital, digit and mark, each differently", () => {
    const shapes = [...alphabet].map((char) => JSON.stringify(textSegments(char, { x: 0, y: 0, height: 10 })));
    expect(shapes.every((shape) => shape !== "[]")).toBe(true);
    expect(new Set(shapes).size).toBe(alphabet.length);
  });

  it("tells zero from O", () => {
    const at = { x: 0, y: 0, height: 10 };
    expect(textSegments("0", at)).not.toEqual(textSegments("O", at));
  });

  it("draws lowercase as capitals and leaves spaces and unknown characters blank", () => {
    const at = { x: 0, y: 0, height: 10 };
    expect(textSegments("hi", at)).toEqual(textSegments("HI", at));
    expect(textSegments(" ", at)).toEqual([]);
    expect(hasGlyph("?")).toBe(false);
    expect(textSegments("A?B", at)).toEqual(textSegments("A B", at));
  });

  it("keeps text within its height and its measured width", () => {
    const text = "SUPER WARDEN 1250";
    const box = bounds(textSegments(text, { x: 20, y: 30, height: 7 }));
    expect(box.top).toBeGreaterThanOrEqual(30);
    expect(box.bottom).toBeLessThanOrEqual(37);
    expect(box.left).toBeGreaterThanOrEqual(20);
    expect(box.right).toBeLessThanOrEqual(20 + textWidth(text, 7) + 1e-9);
  });

  it("aligns to the left edge, the centre or the right edge", () => {
    const text = "HI SCORE";
    const left = bounds(textSegments(text, { x: 180, y: 0, height: 10, align: "left" }));
    const centre = bounds(textSegments(text, { x: 180, y: 0, height: 10, align: "center" }));
    const right = bounds(textSegments(text, { x: 180, y: 0, height: 10, align: "right" }));
    // H starts and E ends on the cell edges, so the ink spans the measured width.
    expect(left.left).toBeCloseTo(180);
    expect((centre.left + centre.right) / 2).toBeCloseTo(180);
    expect(right.right).toBeCloseTo(180);
  });

  it("draws the marks the menus need, each inside its cell", () => {
    for (const mark of "./%<") {
      expect(hasGlyph(mark), mark).toBe(true);
      const box = bounds(textSegments(mark, { x: 0, y: 0, height: 10 }));
      expect(box.left, mark).toBeGreaterThanOrEqual(0);
      expect(box.right, mark).toBeLessThanOrEqual(6);
      expect(box.top, mark).toBeGreaterThanOrEqual(0);
      expect(box.bottom, mark).toBeLessThanOrEqual(10);
    }
    const at = { x: 0, y: 0, height: 10 };
    expect(textSegments("<", at)).not.toEqual(textSegments(">", at));
    expect(textSegments("/", at)).not.toEqual(textSegments("%", at));
  });

  it("measures nothing for empty text", () => {
    expect(textWidth("", 10)).toBe(0);
    expect(textSegments("", { x: 0, y: 0, height: 10 })).toEqual([]);
  });
});
