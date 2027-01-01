import { describe, expect, it } from "vitest";
import type { MenuRow } from "./menu";
import { menuPicture, menuTap, screenRows } from "./menu-screen";

const rows: readonly MenuRow[] = [
  { id: "level", label: "LEVEL", kind: "value", value: "5", atMin: false, atMax: false },
  { id: "low", label: "LOW", kind: "value", value: "0", atMin: true, atMax: false },
  { id: "high", label: "HIGH", kind: "value", value: "9", atMin: false, atMax: true },
  { id: "back", label: "BACK", kind: "action" },
];
const layout = screenRows(rows.length);
const picture = (index: number, more = {}) =>
  menuPicture({ heading: "THINGS", rows, layout, index, soundLocked: false, ...more });
const middleOf = (index: number) => layout[index].y + layout[index].height / 2;

describe("a menu screen's picture", () => {
  it("marks each way a value can still go, and neither way on an action", () => {
    const marks = (index: number) =>
      picture(0)
        .texts.filter(({ text, y }) => "<>".includes(text) && y > layout[index].y && y < middleOf(index))
        .sort((a, b) => a.x - b.x)
        .map(({ text }) => text);
    expect(rows.map((_, index) => marks(index))).toEqual([["<", ">"], [">"], ["<"], []]);
  });

  it("draws the box round the chosen row", () => {
    rows.forEach((_, index) => {
      const heights = picture(index).strokes.flatMap(({ points }) => points.filter((_, i) => i % 2));
      expect(Math.min(...heights)).toBe(layout[index].y);
      expect(Math.max(...heights)).toBe(layout[index].y + layout[index].height);
    });
  });

  it("adds a line for a note, and one while the sound is locked", () => {
    const plain = picture(0).texts.length;
    expect(picture(0, { note: "TAKE CARE" }).texts.map(({ text }) => text)).toContain("TAKE CARE");
    expect(picture(0, { note: "TAKE CARE", alert: "FAILED" }).texts).toHaveLength(plain + 1);
    expect(picture(0, { soundLocked: true }).texts).toHaveLength(plain + 1);
  });
});

describe("a tap on a menu screen", () => {
  it("steps a value down on the left of it and up on the right, and only focuses on its label", () => {
    const tapped = (x: number) => menuTap(rows, layout, { x, y: middleOf(0) });
    expect(tapped(60)).toMatchObject({ index: 0, press: { left: false, right: false, confirm: false } });
    expect(tapped(195)).toMatchObject({ index: 0, press: { left: true, right: false, confirm: false } });
    expect(tapped(325)).toMatchObject({ index: 0, press: { left: false, right: true, confirm: false } });
  });

  it("chooses an action anywhere along its row", () => {
    for (const x of [40, 180, 330])
      expect(menuTap(rows, layout, { x, y: middleOf(3) })).toMatchObject({ index: 3, press: { confirm: true } });
  });

  it("does nothing between rows or beside them", () => {
    expect(menuTap(rows, layout, { x: 60, y: layout[0].y - 1 })).toBeUndefined();
    expect(menuTap(rows, layout, { x: 60, y: layout[0].y + layout[0].height + 1 })).toBeUndefined();
    expect(menuTap(rows, layout, { x: 5, y: middleOf(0) })).toBeUndefined();
    expect(menuTap(rows, layout, { x: 355, y: middleOf(0) })).toBeUndefined();
  });
});
