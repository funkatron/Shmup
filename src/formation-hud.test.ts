import { describe, expect, it } from "vitest";
import {
  deltaSlots,
  formationHud,
  formationHudAlpha,
  formationHudCentres,
  formationIcons,
  formationNames,
} from "./formation-hud";

describe("formation strip", () => {
  it("has a pictogram with four drones for every formation", () => {
    for (const name of formationNames) expect(formationIcons[name].pips).toHaveLength(4);
  });

  it("keeps every pictogram inside its box", () => {
    const half = formationHud.box / 2;
    for (const name of formationNames) {
      const { ship, pips, marks } = formationIcons[name];
      for (const point of [ship, ...pips, ...marks.flat()]) {
        expect(Math.abs(point.x), name).toBeLessThanOrEqual(half);
        expect(Math.abs(point.y), name).toBeLessThanOrEqual(half);
      }
    }
  });

  it("draws no two formations alike", () => {
    const drawn = formationNames.map((name) => JSON.stringify(formationIcons[name]));
    expect(new Set(drawn).size).toBe(formationNames.length);
  });

  it("sits centred along the foot of the playfield, in cycle order", () => {
    const centres = formationHudCentres();
    expect(centres).toHaveLength(6);
    expect(centres[0].x + centres[5].x).toBeCloseTo(360, 6);
    expect(centres[1].x - centres[0].x).toBe(26);
    expect(centres.every((c) => c.y === 466)).toBe(true);
    expect(centres[0].x - formationHud.box / 2).toBeGreaterThanOrEqual(0);
  });

  it("stays up for two seconds, fades at the end, and cuts instead with reduced motion", () => {
    expect(formationHud.showSeconds).toBe(2);
    expect(formationHudAlpha(2, false)).toBe(1);
    expect(formationHudAlpha(0.15, false)).toBeCloseTo(0.5, 6);
    expect(formationHudAlpha(0.15, true)).toBe(1);
    expect(formationHudAlpha(0, false)).toBe(0);
    expect(formationHudAlpha(-1, true)).toBe(0);
  });
});

describe("Defensive delta", () => {
  it("puts every drone ahead of the fighter, mirrored left and right", () => {
    for (const count of [1, 2, 3, 4]) {
      const slots = deltaSlots(count);
      expect(slots).toHaveLength(count);
      expect(slots.every((slot) => slot.y <= -17)).toBe(true);
      slots.forEach((slot, i) => {
        const mirror = slots[count - 1 - i];
        expect(slot.x).toBeCloseTo(-mirror.x, 6);
        expect(slot.y).toBeCloseTo(mirror.y, 6);
      });
    }
  });

  it("points forward: the middle drones lead and the outer ones trail", () => {
    expect(deltaSlots(1)).toEqual([{ x: 0, y: -17 }]);
    expect(deltaSlots(3)).toEqual([
      { x: -14, y: -17 },
      { x: 0, y: -27 },
      { x: 14, y: -17 },
    ]);
    const four = deltaSlots(4);
    expect(four[1].y).toBeLessThan(four[0].y);
    expect(four[2].y).toBeLessThan(four[3].y);
  });

  it("is empty with no drones", () => {
    expect(deltaSlots(0)).toEqual([]);
  });
});
