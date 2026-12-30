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
  firstPassWith,
  flightSetSeconds,
  flightShips,
  fullScoutSets,
  lightScoutSets,
  mostHeavyKindsInAPass,
  passHeavies,
  raiderPairStart,
  raiderWingSeconds,
  type ScoutSet,
  mostKindsInAPass,
  quiet,
  scriptProblems,
} from "./encounters";
import { hullFit } from "./hull-art";
import { reaperAttackX, reaperDrift, reaperRules } from "./reaper";
import { passSeconds, route, routeSeconds, valleyStart } from "./meridian";

const others = (roster: ReturnType<typeof passRoster>) =>
  Object.entries(roster)
    .filter(([key, on]) => key !== "scouts" && on)
    .map(([key]) => key);
const scoutCount = (set: keyof typeof scoutFlights) => scoutFlights[set].reduce((sum, flight) => sum + flight.count, 0);

describe("the pass script", () => {
  const valleyPass = valleyStart / passSeconds;
  const kinds = (pass: number) => others(passRoster(pass)).length + (passRoster(pass).scouts === "none" ? 0 : 1);

  it("is sound: every district fully written, no crowd, no third heavy type", () => {
    expect(scriptProblems()).toEqual([]);
  });

  it("starts with a pass of scouts and nothing else", () => {
    expect(lightScoutSets).toContain(passRoster(0).scouts);
    expect(others(passRoster(0))).toEqual([]);
    for (const light of lightScoutSets)
      for (const full of fullScoutSets) expect(scoutCount(light)).toBeLessThan(scoutCount(full));
  });

  // Edward, 2026-12-29, after 1,034 scouts in one flight: "I think we have too many scouts."
  it("sends scouts in fewer than half the passes, small sets, and each set in its turn", () => {
    const sent = route.map((_, pass) => passRoster(pass).scouts).filter((set) => set !== "none");
    expect(sent.length).toBeLessThan(route.length / 2);
    for (const set of Object.keys(scoutFlights) as ScoutSet[]) {
      expect(scoutCount(set)).toBeLessThanOrEqual(12);
      expect(sent).toContain(set);
    }
    sent.slice(1).forEach((set, i) => expect(set).not.toBe(sent[i]));
  });

  // "We need much more diversity": every other type flies often.
  it("sends raiders, frigates and strikers at least ten times each, and stalkers at least eight", () => {
    const times = (type: "raider" | "frigate" | "strikers" | "stalkers") =>
      route.filter((_, pass) => passRoster(pass)[type]).length;
    for (const type of ["raider", "frigate", "strikers"] as const) expect(times(type)).toBeGreaterThanOrEqual(10);
    expect(times("stalkers")).toBeGreaterThanOrEqual(8);
  });

  // Edward, 2026-12-29: "Carriers drop power-ups. I think we need to increase their numbers."
  it("sends a carrier in fourteen passes, five of them in Neon Port, in every district, and never with a patrol Warden", () => {
    const passes = route.flatMap((section, pass) => (passRoster(pass).carrier ? [{ pass, section }] : []));
    expect(passes).toHaveLength(14);
    // "in the initial section ... we need at least 50% more carriers": there were three.
    expect(passes.filter(({ section }) => section.id === "port")).toHaveLength(5);
    expect(new Set(passes.map(({ section }) => section.id)).size).toBe(5);
    for (const { section } of passes) expect(section.patrol).toBe(false);
  });

  it("has every scout set off the screen again within twelve seconds", () => {
    for (const flights of Object.values(scoutFlights)) expect(flightSetSeconds(flights)).toBeLessThan(12);
  });

  it("flies a V as pairs behind the leader, above and below its line", () => {
    const ships = flightShips({ count: 5, fromRight: false, start: 1, spacing: 0.24, altitude: -50, shape: "vee" });
    expect(ships[0]).toMatchObject({ entry: 1, altitude: -50 });
    expect(ships[1].entry).toBeCloseTo(ships[2].entry);
    expect(ships[1].entry).toBeGreaterThan(1);
    expect(ships[3].entry).toBeGreaterThan(ships[1].entry);
    expect(ships[1].altitude + ships[2].altitude).toBeCloseTo(-100);
    expect(ships[1].altitude).not.toBe(ships[2].altitude);
  });

  it("gives each new type of Neon Port a pass alone, or with scouts, before mixing it with others", () => {
    const first = { raider: 1, carrier: 2, strikers: 3, frigate: 5 };
    for (const [kind, pass] of Object.entries(first)) {
      expect(others(passRoster(pass))).toEqual([kind]);
      for (let earlier = 0; earlier < pass; earlier++) expect(others(passRoster(earlier))).not.toContain(kind);
    }
    expect(firstPassWith("raider")).toBe(1);
    expect(firstPassWith("stalkers")).toBe(valleyPass + 2);
  });

  it("never sends more than three types in a pass", () => {
    route.forEach((_, pass) => expect(kinds(pass)).toBeLessThanOrEqual(mostKindsInAPass));
  });

  // Edward, 2026-12-29: "Let's allow two heavy enemy types at a time. This includes wardens, reapers,
  // stalkers, frigates, and raiders."
  it("brings at most two heavy types in a pass, and lets a Warden's pass send another type", () => {
    route.forEach((_, pass) => expect(passHeavies(pass).length).toBeLessThanOrEqual(mostHeavyKindsInAPass));
    const wardenPasses = route.flatMap((section, pass) => (section.patrol ? [pass] : []));
    expect(wardenPasses).toHaveLength(6);
    for (const pass of wardenPasses) {
      expect(passHeavies(pass)).toContain("warden");
      expect(kinds(pass)).toBeGreaterThan(0);
    }
    expect(route.some((_, pass) => passHeavies(pass).length === 2)).toBe(true);
    const twins = Math.floor(reaperArrivals()[1].time / passSeconds);
    expect(passHeavies(twins)).toContain("reaper");
  });

  it("sends raiders as a pair from Arc Reactor on", () => {
    expect(raiderPairStart).toBe(route.findIndex((section) => section.id === "reactor") * passSeconds);
    expect(raiderWingSeconds).toBeGreaterThan(0.5);
  });

  it("keeps the valley's descent empty, then the Reaper alone, with stalkers and roof guns only from the valley on", () => {
    expect(passRoster(valleyPass)).toEqual(quiet);
    expect(reaperTime()).toBe(valleyStart + passSeconds);
    expect(passRoster(valleyPass + 1)).toEqual(quiet);
    for (let pass = 0; pass < valleyPass; pass++) {
      expect(passRoster(pass).stalkers).toBe(false);
      expect(passRoster(pass).bastions).toBe(false);
    }
    expect(passRoster(valleyPass + 2)).toEqual({ ...quiet, stalkers: true });
  });

  it("sends every type somewhere, nothing before the route, and keeps the last pass's carriers after it", () => {
    const sent = new Set(route.flatMap((_, pass) => others(passRoster(pass))));
    expect([...sent].sort()).toEqual(others(fullRoster).sort());
    expect(passRoster(-1)).toEqual(quiet);
    expect(passRoster(route.length - 1).carrier).toBe(true);
    expect(passRoster(route.length)).toEqual(passRoster(route.length - 1));
    expect(passRoster(route.length + 5)).toEqual(passRoster(route.length - 1));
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

describe("tuned widths", () => {
  it("grows the hit area with a tuned width", () => {
    expect(hitHalfWidth("frigate", 80) / hitHalfWidth("frigate", 40)).toBeCloseTo(2);
    expect(hitHalfHeight("frigate", 80) / hitHalfHeight("frigate", 40)).toBeCloseTo(2);
    expect(hitHalfWidth("stalker", 72)).toBeCloseTo(36);
  });
});

describe("Reaper arrivals", () => {
  const reaperWidth = 80;

  it("sends the valley Reaper first, then two more about 30 seconds before the Super Warden", () => {
    const arrivals = reaperArrivals();
    expect(arrivals[0]).toEqual({ time: reaperTime(), lane: 0 });
    const twins = arrivals.slice(1);
    expect(twins.map((twin) => twin.lane).sort()).toEqual([-1, 1]);
    for (const twin of twins) expect(twin.time).toBe(routeSeconds - twinReaperLead);
    expect(twinReaperLead).toBeGreaterThanOrEqual(25);
    expect(twinReaperLead).toBeLessThanOrEqual(35);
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
