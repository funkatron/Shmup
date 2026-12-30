import { describe, expect, it } from "vitest";
import { scoutEntryFloor, scoutFanAngles, scoutPosition, scoutProgress, scoutRules } from "./scout";
import { flightShips, scoutFlights, type ScoutFlight } from "./encounters";
import { route } from "./meridian";
import { reinforcementFlights } from "./reinforcements";
import { scoutPathPlace } from "./scout-paths";
import { pinRules } from "./test-rules";

pinRules();

// The game's fan before it moved here (build 3bf507b).
const oldOffsets = [-0.34, 0, 0.34];

// The game's values before Edward's Tune run on build 3054a3a (2026-12-17).
const previousRules = {
  ...scoutRules,
  rateLeft: 102,
  rateRight: 148,
  fanShots: 3,
  fanSpread: (0.68 * 180) / Math.PI,
  shotSpeed: 120,
  fanDelay: 1.2,
};

describe("scout path", () => {
  // Edward, 2026-12-30: "make sure that scouts don't come in from anywhere lower than the top 1/3 of the screen."
  it("comes in within the top third of the screen, on every path, in every pass, from either side", () => {
    const flights: ScoutFlight[] = [...Object.values(scoutFlights), ...Object.values(reinforcementFlights)].flat();
    const entries: number[] = [];
    for (const section of route)
      for (const flown of flights)
        for (const { altitude, slot } of flightShips(flown))
          for (let age = 0; age < 8; age += 1 / 60) {
            const course = { bend: section.bend, arcs: section.scoutArcs, depth: section.depth };
            const { x, y } =
              !flown.path || flown.path === "cross"
                ? scoutPosition(scoutProgress(age, flown.fromRight), flown.fromRight, course, altitude)
                : scoutPathPlace(flown.path, age, slot);
            const inside = x > -12 && x < 372 && y > -12 && y < 492;
            if (!inside) continue;
            expect(y, `${flown.path ?? "cross"} in ${section.id}`).toBeLessThanOrEqual(scoutEntryFloor);
            entries.push(y);
            break;
          }
    expect(entries.length).toBeGreaterThan(1000);
  });
});

describe("scout fan", () => {
  it("fires the same three shots as before", () => {
    for (const aim of [-2, 0.4, Math.PI / 2]) {
      const angles = scoutFanAngles(aim, previousRules);
      expect(angles).toHaveLength(3);
      angles.forEach((angle, i) => expect(angle).toBeCloseTo(aim + oldOffsets[i], 12));
    }
  });

  it("fires nothing when tuned to no shots, and one shot straight along the aim", () => {
    expect(scoutFanAngles(1, { ...scoutRules, fanShots: 0 })).toEqual([]);
    expect(scoutFanAngles(1, { ...scoutRules, fanShots: 1 })).toEqual([1]);
  });
});
