import { describe, expect, it } from "vitest";
import { formationHud, formationHudCentres, formationIcons, formationNames } from "./formation-hud";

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
});
