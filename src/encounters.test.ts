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
  mostKindsInAPass,
  quiet,
  scriptProblems,
} from "./encounters";
import { hullFit } from "./hull-art";
import { reaperAttackX, reaperDrift, reaperRules } from "./reaper";
import { passSeconds, route, routeSeconds, valleyStart } from "./meridian";
import { scoutOnScreen, scoutProgress } from "./scout";

const others = (roster: ReturnType<typeof passRoster>) =>
  Object.entries(roster)
    .filter(([key, on]) => key !== "scouts" && on)
    .map(([key]) => key);
const scoutCount = (set: keyof typeof scoutFlights) => scoutFlights[set].reduce((sum, flight) => sum + flight.count, 0);

describe("the pass script", () => {
  const valleyPass = valleyStart / passSeconds;
  const kinds = (pass: number) => others(passRoster(pass)).length + (passRoster(pass).scouts === "none" ? 0 : 1);

  it("is sound: every district fully written, no crowd, nothing with a Warden", () => {
    expect(scriptProblems()).toEqual([]);
  });

  it("starts with two passes of light scout runs and nothing else", () => {
    for (const pass of [0, 1]) {
      expect(passRoster(pass).scouts).toBe("light");
      expect(others(passRoster(pass))).toEqual([]);
    }
    expect(scoutCount("light")).toBeLessThan(scoutCount("full"));
  });

  // Edward, 2026-12-29: the sky was empty for five to seven seconds at a time.
  it("spreads a light pass's flights over the whole pass", () => {
    const starts = scoutFlights.light.map((flight) => flight.start);
    [...starts, passSeconds + starts[0]].slice(1).forEach((start, i) => expect(start - starts[i]).toBeLessThan(4));
  });

  it("has every scout across the screen before its pass ends", () => {
    for (const flights of Object.values(scoutFlights))
      for (const { count, fromRight, start, spacing } of flights) {
        const flown = passSeconds - (start + spacing * (count - 1));
        expect(scoutOnScreen(scoutProgress(flown, fromRight))).toBe(false);
      }
  });

  it("gives each new type of Neon Port a pass alone before mixing it with others", () => {
    const alone = { carrier: 2, raider: 4, frigate: 6, strikers: 8 };
    for (const [kind, pass] of Object.entries(alone)) {
      expect(passRoster(pass)).toEqual({ ...quiet, [kind]: true });
      for (let earlier = 0; earlier < pass; earlier++) expect(others(passRoster(earlier))).not.toContain(kind);
    }
  });

  it("never sends more than three types in a pass, and three only in Crown Gate", () => {
    route.forEach((section, pass) => {
      expect(kinds(pass)).toBeLessThanOrEqual(mostKindsInAPass);
      if (section.id !== "crown") expect(kinds(pass)).toBeLessThanOrEqual(2);
    });
  });

  // Edward, 2026-12-28: the heavies are the patrol Warden and the Reaper, and each gets its moment.
  it("sends nothing else on a pass with a patrol Warden or a Reaper", () => {
    const wardenPasses = route.flatMap((section, pass) => (section.patrol ? [pass] : []));
    expect(wardenPasses).toHaveLength(6);
    const reaperPasses = reaperArrivals().map((arrival) => Math.floor(arrival.time / passSeconds));
    for (const pass of [...wardenPasses, ...reaperPasses]) expect(passRoster(pass)).toEqual(quiet);
  });

  it("sends only light scouts on the pass before each patrol Warden", () => {
    route.forEach((section, pass) => {
      if (section.patrol) expect(passRoster(pass - 1)).toEqual({ ...quiet, scouts: "light" });
    });
  });

  it("keeps the valley's descent empty, then the Reaper alone, with stalkers and roof guns only from the valley on", () => {
    expect(passRoster(valleyPass)).toEqual(quiet);
    expect(reaperTime()).toBe(valleyStart + passSeconds);
    for (let pass = 0; pass < valleyPass; pass++) {
      expect(passRoster(pass).stalkers).toBe(false);
      expect(passRoster(pass).bastions).toBe(false);
    }
    expect(passRoster(valleyPass + 3)).toEqual({ ...quiet, stalkers: true });
  });

  it("sends every type somewhere, nothing before the route, and keeps the last pass's carriers after it", () => {
    const sent = new Set(route.flatMap((_, pass) => others(passRoster(pass))));
    expect([...sent].sort()).toEqual(others(fullRoster).sort());
    expect(route.some((_, pass) => passRoster(pass).scouts === "full")).toBe(true);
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
