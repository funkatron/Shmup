import { describe, expect, it } from "vitest";
import {
  defaultSpeeds,
  enemyWidths,
  fullRoster,
  hitHalfHeight,
  hitHalfWidth,
  passRoster,
  reaperArrivals,
  reaperTime,
  twinReaperLead,
  scoutFlights,
  defaultJoins,
} from "./encounters";
import { hullFit } from "./hull-art";
import { reaperAttackX, reaperDrift, reaperRules } from "./reaper";
import { passSeconds, routeSeconds, valleyStart } from "./meridian";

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

  // Edward's 2026-12-18 Tune run spreads the build-up over nine passes.
  it("adds the carrier, then the raider, then the frigate, then the strikers, a pass or two apart", () => {
    expect(others(passRoster(2))).toEqual(["carrier"]);
    expect(others(passRoster(3))).toEqual(["carrier", "raider"]);
    expect(others(passRoster(4))).toEqual(["carrier", "raider"]);
    expect(others(passRoster(5))).toEqual(["carrier", "raider", "frigate"]);
    expect(others(passRoster(7))).toEqual(["carrier", "raider", "frigate", "strikers"]);
    expect(passRoster(8).scouts).toBe("light");
  });

  it("reaches the full script on the tenth pass", () => {
    expect(passRoster(9)).toEqual(fullRoster);
  });
});

describe("valley return", () => {
  const valleyPass = valleyStart / passSeconds;

  it("keeps the descent pass empty, then returns with light scouts only", () => {
    expect(passRoster(valleyPass).scouts).toBe("none");
    expect(others(passRoster(valleyPass))).toEqual([]);
    expect(passRoster(valleyPass + 1).scouts).toBe("light");
    expect(others(passRoster(valleyPass + 1))).toEqual([]);
  });

  // Edward's 2026-12-18 Tune run brings the full script back before the stalkers and roof guns.
  it("opens with the Reaper over light scouts, then the full script, then the stalkers and roof guns", () => {
    expect(reaperTime()).toBe(valleyStart + passSeconds);
    expect(others(passRoster(valleyPass + 2))).toEqual([]);
    expect(passRoster(valleyPass + 3)).toEqual({ ...fullRoster, stalkers: false, bastions: false });
    expect(passRoster(valleyPass + 4)).toEqual(fullRoster);
  });

  it("leaves the passes between the opening and the valley at full strength", () => {
    for (let pass = 9; pass < valleyPass; pass++) expect(passRoster(pass)).toEqual(fullRoster);
  });
});

describe("enemy sizes", () => {
  it("draws every non-scout except the small, fast strikers at least twice as wide as a scout", () => {
    for (const [kind, width] of Object.entries(enemyWidths)) {
      if (kind !== "scout" && kind !== "striker") expect(width).toBeGreaterThanOrEqual(2 * enemyWidths.scout);
    }
    expect(enemyWidths.striker).toBe(enemyWidths.scout);
  });

  it("uses the sizes and speeds from Edward's 2026-12-13 tuning run and 2026-12-18 Tune run", () => {
    expect(enemyWidths).toMatchObject({ raider: 60, stalker: 56, frigate: 86 });
    expect(defaultSpeeds).toMatchObject({ scout: 1, stalker: 1.35, carrier: 0.8, frigate: 0.8 });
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
    const joins = { ...defaultJoins, fullScouts: 5, strikers: 8 };
    expect(passRoster(7, joins).strikers).toBe(false);
    expect(passRoster(7, joins).scouts).toBe("full");
    expect(passRoster(8, joins)).toEqual(fullRoster);
  });

  it("can start the full scout flights before the other types", () => {
    const joins = { ...defaultJoins, fullScouts: 0 };
    expect(passRoster(0, joins).scouts).toBe("full");
    expect(others(passRoster(0, joins))).toEqual([]);
  });

  it("keeps the valley descent empty and follows tuned valley joins", () => {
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

describe("Reaper arrivals", () => {
  const reaperWidth = 80;

  it("sends the valley Reaper on its join, then two more about 30 seconds before the Super Warden", () => {
    const arrivals = reaperArrivals();
    expect(arrivals[0]).toEqual({ time: reaperTime(), lane: 0 });
    const twins = arrivals.slice(1);
    expect(twins.map((twin) => twin.lane).sort()).toEqual([-1, 1]);
    for (const twin of twins) expect(twin.time).toBe(routeSeconds - twinReaperLead);
    expect(twinReaperLead).toBeGreaterThanOrEqual(25);
    expect(twinReaperLead).toBeLessThanOrEqual(35);
  });

  it("moves only the valley Reaper with its tuned join", () => {
    const arrivals = reaperArrivals({ ...defaultJoins, valleyReaper: 4 });
    expect(arrivals[0].time).toBe(valleyStart + 4 * passSeconds);
    expect(arrivals.slice(1).map((twin) => twin.time)).toEqual(
      reaperArrivals()
        .slice(1)
        .map((twin) => twin.time),
    );
  });

  it("keeps the valley Reaper's sweep across the middle of the playfield", () => {
    const xs = Array.from({ length: 200 }, (_, i) => reaperDrift(0, i / 10).x);
    expect(Math.min(...xs)).toBeCloseTo(180 - reaperRules.sweep, 0);
    expect(Math.max(...xs)).toBeCloseTo(180 + reaperRules.sweep, 0);
    // The hull stays fully on the 360-pixel playfield.
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(reaperWidth / 2);
    expect(Math.max(...xs)).toBeLessThanOrEqual(360 - reaperWidth / 2);
  });

  it("keeps the twins' hulls apart, each on its own side, while they drift", () => {
    for (let i = 0; i < 200; i++) {
      const left = reaperDrift(-1, i / 10);
      const right = reaperDrift(1, i / 10);
      expect(right.x - left.x).toBeGreaterThanOrEqual(reaperWidth);
      expect(left.x).toBeLessThan(180);
      expect(right.x).toBeGreaterThan(180);
    }
  });

  it("keeps the twins on their own sides when they close in to strike", () => {
    for (const shipX of [0, 120, 180, 240, 360]) {
      expect(reaperAttackX(1, shipX) - reaperAttackX(-1, shipX)).toBeGreaterThanOrEqual(reaperWidth);
      expect(reaperAttackX(0, shipX)).toBe(Math.min(320, Math.max(40, shipX)));
    }
  });
});
