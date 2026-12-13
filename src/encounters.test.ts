import { describe, expect, it } from "vitest";
import {
  defaultSpeeds,
  enemyWidths,
  fullRoster,
  hitHalfHeight,
  hitHalfWidth,
  passRoster,
  reaperTime,
  scoutFlights,
  defaultJoins,
} from "./encounters";
import { passSeconds, valleyStart } from "./meridian";

const others = (roster: ReturnType<typeof passRoster>) =>
  Object.entries(roster)
    .filter(([key, on]) => key !== "scouts" && on)
    .map(([key]) => key);
const scoutCount = (set: keyof typeof scoutFlights) => scoutFlights[set].reduce((sum, flight) => sum + flight.count, 0);

describe("opening build-up", () => {
  it("starts with two passes of light scout runs and nothing else", () => {
    for (const pass of [0, 1]) {
      expect(passRoster(pass).scouts).toBe("light");
      expect(others(passRoster(pass))).toEqual([]);
    }
    expect(scoutFlights.light).toHaveLength(2);
    expect(scoutCount("light")).toBeLessThan(scoutCount("full") / 2);
  });

  it("adds the raider, then the carrier, then the frigate, one per pass", () => {
    expect(others(passRoster(2))).toEqual(["raider"]);
    expect(others(passRoster(3))).toEqual(["carrier", "raider"]);
    expect(others(passRoster(4))).toEqual(["carrier", "raider", "frigate"]);
  });

  it("reaches the full script on the sixth pass", () => {
    expect(passRoster(5)).toEqual(fullRoster);
  });
});

describe("valley return", () => {
  const valleyPass = valleyStart / passSeconds;

  it("keeps the fly-in pass empty, then returns with light scouts only", () => {
    expect(passRoster(valleyPass).scouts).toBe("none");
    expect(others(passRoster(valleyPass))).toEqual([]);
    expect(passRoster(valleyPass + 1).scouts).toBe("light");
    expect(others(passRoster(valleyPass + 1))).toEqual([]);
  });

  it("adds the stalkers and roof guns next, then the full script and the Reaper", () => {
    expect(others(passRoster(valleyPass + 2))).toEqual(["stalkers", "bastions"]);
    expect(passRoster(valleyPass + 3)).toEqual(fullRoster);
    expect(reaperTime()).toBe(valleyStart + 3 * passSeconds);
  });

  it("leaves the passes between the opening and the valley at full strength", () => {
    for (let pass = 5; pass < valleyPass; pass++) expect(passRoster(pass)).toEqual(fullRoster);
  });
});

describe("enemy sizes", () => {
  it("draws every non-scout except the small, fast strikers at least twice as wide as a scout", () => {
    for (const [kind, width] of Object.entries(enemyWidths)) {
      if (kind !== "scout" && kind !== "striker") expect(width).toBeGreaterThanOrEqual(2 * enemyWidths.scout);
    }
    expect(enemyWidths.striker).toBe(enemyWidths.scout);
  });

  it("uses the sizes and striker speed from Edward's 2026-12-13 tuning run", () => {
    expect(enemyWidths).toMatchObject({ raider: 60, stalker: 56, frigate: 72 });
    expect(defaultSpeeds.striker).toBe(1.35);
    expect(defaultSpeeds.raider).toBe(1);
  });

  it("draws the frigate at least 50% wider than its former 40 pixels", () => {
    expect(enemyWidths.frigate).toBeGreaterThanOrEqual(60);
  });

  it("grows each hit area in proportion to its hull", () => {
    expect(hitHalfWidth("scout")).toBeCloseTo(9);
    expect(hitHalfWidth("raider")).toBeCloseTo((12.5 * 60) / 34);
    expect(hitHalfWidth("frigate")).toBeCloseTo((24 * 72) / 60);
    expect(hitHalfWidth("striker")).toBeCloseTo(12);
  });

  it("grows each hit area's height by the same factor as its width", () => {
    expect(hitHalfHeight("scout")).toBeCloseTo(12);
    expect(hitHalfHeight("striker")).toBeCloseTo(12);
    expect(hitHalfHeight("raider")).toBeCloseTo((12 * 60) / 34);
    expect(hitHalfHeight("frigate")).toBeCloseTo((18 * 72) / 60);
  });
});

describe("tuned join passes", () => {
  const valleyPass = valleyStart / passSeconds;

  it("brings a type in on the pass its join names", () => {
    const joins = { ...defaultJoins, frigate: 1 };
    expect(passRoster(0, joins).frigate).toBe(false);
    expect(passRoster(1, joins).frigate).toBe(true);
    expect(passRoster(1, joins).raider).toBe(false);
  });

  it("stretches the opening until the last type has joined", () => {
    const joins = { ...defaultJoins, strikers: 8 };
    expect(passRoster(7, joins).strikers).toBe(false);
    expect(passRoster(7, joins).scouts).toBe("full");
    expect(passRoster(8, joins)).toEqual(fullRoster);
  });

  it("can start the full scout flights before the other types", () => {
    const joins = { ...defaultJoins, fullScouts: 0 };
    expect(passRoster(0, joins).scouts).toBe("full");
    expect(others(passRoster(0, joins))).toEqual([]);
  });

  it("keeps the valley fly-in empty and moves the Reaper with the valley's full script", () => {
    const joins = { ...defaultJoins, valleyStalkers: 1, valleyFull: 2 };
    expect(others(passRoster(valleyPass, joins))).toEqual([]);
    expect(others(passRoster(valleyPass + 1, joins))).toEqual(["stalkers", "bastions"]);
    expect(passRoster(valleyPass + 2, joins)).toEqual(fullRoster);
    expect(reaperTime(joins)).toBe(valleyStart + 2 * passSeconds);
  });

  it("brings the Reaper with the full script even when the stalkers join later", () => {
    expect(reaperTime({ ...defaultJoins, valleyStalkers: 4, valleyFull: 2 })).toBe(valleyStart + 2 * passSeconds);
  });
});

describe("tuned widths", () => {
  it("grows the hit area with a tuned width", () => {
    expect(hitHalfWidth("frigate", 80)).toBeCloseTo(32);
    expect(hitHalfHeight("frigate", 80)).toBeCloseTo(24);
  });
});
