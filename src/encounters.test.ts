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
import { hullFit } from "./hull-art";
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

  it("opens with the Reaper over light scouts, then the stalkers and roof guns, then the full script", () => {
    expect(reaperTime()).toBe(valleyStart + passSeconds);
    expect(others(passRoster(valleyPass + 2))).toEqual([]);
    expect(others(passRoster(valleyPass + 3))).toEqual(["stalkers", "bastions"]);
    expect(passRoster(valleyPass + 3).scouts).toBe("light");
    expect(passRoster(valleyPass + 4)).toEqual(fullRoster);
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

  it("fits each redrawn hull's hit area to 85% of the hull, wingtip to wingtip and nose to tail", () => {
    for (const kind of ["scout", "raider", "carrier", "frigate"] as const) {
      const { aspect } = hullFit(kind);
      expect(hitHalfWidth(kind)).toBeCloseTo((enemyWidths[kind] * 0.85) / 2);
      expect(hitHalfHeight(kind)).toBeCloseTo((enemyWidths[kind] * aspect * 0.85) / 2);
    }
  });

  it("keeps the striker and stalker hit areas from the resize", () => {
    expect(hitHalfWidth("striker")).toBeCloseTo(12);
    expect(hitHalfHeight("striker")).toBeCloseTo(12);
    expect(hitHalfWidth("stalker")).toBeCloseTo((18 * 56) / 36);
    expect(hitHalfHeight("stalker")).toBeCloseTo((12 * 56) / 36);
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

  it("keeps the valley fly-in empty and follows tuned valley joins", () => {
    const joins = { ...defaultJoins, valleyStalkers: 1, valleyFull: 2 };
    expect(others(passRoster(valleyPass, joins))).toEqual([]);
    expect(others(passRoster(valleyPass + 1, joins))).toEqual(["stalkers", "bastions"]);
    expect(passRoster(valleyPass + 2, joins)).toEqual(fullRoster);
  });

  it("brings the Reaper on its own join, whenever the full script starts", () => {
    expect(reaperTime({ ...defaultJoins, valleyReaper: 3, valleyFull: 1 })).toBe(valleyStart + 3 * passSeconds);
    expect(reaperTime({ ...defaultJoins, valleyReaper: 1, valleyFull: 5 })).toBe(valleyStart + passSeconds);
  });

  it("leaves the roster alone when only the Reaper's join changes", () => {
    const joins = { ...defaultJoins, valleyReaper: 5 };
    for (let pass = valleyPass; pass < valleyPass + 6; pass++)
      expect(passRoster(pass, joins)).toEqual(passRoster(pass));
  });
});

describe("tuned widths", () => {
  it("grows the hit area with a tuned width", () => {
    expect(hitHalfWidth("frigate", 80) / hitHalfWidth("frigate", 40)).toBeCloseTo(2);
    expect(hitHalfHeight("frigate", 80) / hitHalfHeight("frigate", 40)).toBeCloseTo(2);
    expect(hitHalfWidth("stalker", 72)).toBeCloseTo(36);
  });
});
