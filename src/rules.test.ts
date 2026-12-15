import { crownStart, routeSection, routeSeconds, valleyEnd, valleyStart } from "./meridian";
import { activeObstacles, hitsObstacle, obstacleY, valleyDescent, valleyObstacles } from "./valley";
import { describe, expect, it } from "vitest";
import {
  bastionGunHp,
  cannonRestSteps,
  cityRouteTime,
  hullHalfWidth,
  loadoutComplete,
  nextChip,
  simSlices,
  superWardenMaxHp,
  patrolWardenMaxHp,
  patrolWardenCrackedHp,
  patrolWardenCondition,
  type ChipKind,
  type ChipLoadout,
} from "./rules";

const fresh = (): ChipLoadout => ({ cannonLevel: 1, missileLevel: 0, drones: 0 });

function apply(loadout: ChipLoadout, kind: ChipKind) {
  if (loadoutComplete(loadout)) return;
  if (kind === "cannon") loadout.cannonLevel += 1;
  else if (kind === "missile") loadout.missileLevel += 1;
  else loadout.drones += 1;
}

describe("durability", () => {
  it("gives the Super Warden 600 HP and each Bastion gun 4 HP", () => {
    expect(superWardenMaxHp).toBe(600);
    expect(bastionGunHp).toBe(4);
  });
  it("gives a patrol Warden 100 HP and cracks its hull in the last quarter", () => {
    expect(patrolWardenMaxHp).toBe(100);
    expect(patrolWardenCrackedHp / patrolWardenMaxHp).toBeCloseTo(0.24, 6);
  });
  it("shows a fresh patrol Warden a full bar, an even pace and a whole hull", () => {
    expect(patrolWardenCondition(100)).toEqual({ health: 1, pace: 1, cracked: false });
  });
  it("halves the bar and quickens the pace at 50 HP, the old maximum", () => {
    const half = patrolWardenCondition(50);
    expect(half.health).toBeCloseTo(0.5, 6);
    expect(half.pace).toBeCloseTo(1.35, 6);
    expect(half.cracked).toBe(false);
  });
  it("cracks the hull at 24 HP and not at 25", () => {
    expect(patrolWardenCondition(25).cracked).toBe(false);
    expect(patrolWardenCondition(24).cracked).toBe(true);
  });
  it("empties the bar and reaches the fastest pace at 0 HP", () => {
    const spent = patrolWardenCondition(0);
    expect(spent.health).toBe(0);
    expect(spent.pace).toBeCloseTo(1.7, 6);
  });
});

describe("nextChip", () => {
  it("skips a full cannon track and still offers a missile", () => {
    let index = 0;
    const loadout = fresh();
    const kinds: ChipKind[] = [];
    for (let drop = 0; drop < 12; drop++) {
      const chip = nextChip(index, loadout);
      kinds.push(chip.kind);
      index = chip.nextIndex;
      apply(loadout, chip.kind);
    }
    expect(kinds).toEqual([
      "cannon",
      "missile",
      "double",
      "cannon",
      "missile",
      "double",
      "cannon",
      "missile",
      "double",
      "missile",
      "double",
      "cannon",
    ]);
    expect(loadout).toEqual({ cannonLevel: 4, missileLevel: 4, drones: 4 });
    expect(loadoutComplete(loadout)).toBe(true);
  });

  it("keeps cycling once every track is full so the pickup can bank a reserve", () => {
    const loadout = { cannonLevel: 4, missileLevel: 4, drones: 4 };
    expect(nextChip(0, loadout)).toEqual({ kind: "cannon", nextIndex: 1 });
    expect(nextChip(1, loadout)).toEqual({ kind: "missile", nextIndex: 2 });
    expect(nextChip(2, loadout)).toEqual({ kind: "double", nextIndex: 0 });
  });
});

describe("cannonRestSteps", () => {
  it("rests two steps after the fourth shot and one step between the others", () => {
    expect(cannonRestSteps(1)).toBe(1);
    expect(cannonRestSteps(2)).toBe(1);
    expect(cannonRestSteps(3)).toBe(1);
    expect(cannonRestSteps(0)).toBe(2);
  });
});

describe("hullHalfWidth", () => {
  it("uses the drawn Warden width", () => {
    expect(hullHalfWidth("super-warden", 0.45 * 1.3)).toBeCloseTo(30.42);
    expect(hullHalfWidth("patrol-warden", 0.2)).toBeCloseTo(10.4);
  });
});

describe("cityRouteTime", () => {
  it("opens a normal arrival on Neon Port and boss practice on Crown Gate", () => {
    expect(
      cityRouteTime({
        bossPractice: false,
        arriving: true,
        introTime: 0,
        untilBoss: routeSeconds,
        routeSeconds,
      }),
    ).toBeCloseTo(-2.6);
    expect(
      cityRouteTime({
        bossPractice: false,
        arriving: true,
        introTime: 2.6,
        untilBoss: routeSeconds,
        routeSeconds,
      }),
    ).toBeCloseTo(0);
    expect(
      cityRouteTime({
        bossPractice: true,
        arriving: true,
        introTime: 0,
        untilBoss: 0,
        routeSeconds,
      }),
    ).toBeCloseTo(crownStart - 2.6);
    expect(
      cityRouteTime({
        bossPractice: true,
        arriving: true,
        introTime: 2.6,
        untilBoss: 0,
        routeSeconds,
      }),
    ).toBeCloseTo(crownStart);
  });

  it("opens valley practice over the descent", () => {
    const state = {
      bossPractice: false,
      arriving: true,
      introTime: 0,
      startTime: valleyStart,
      untilBoss: routeSeconds - valleyStart,
      routeSeconds,
    };
    expect(cityRouteTime(state)).toBeCloseTo(valleyStart - 2.6);
    expect(cityRouteTime({ ...state, arriving: false })).toBe(valleyStart);
  });

  it("follows encounter time after the arrival", () => {
    expect(
      cityRouteTime({
        bossPractice: false,
        arriving: false,
        introTime: 2.6,
        untilBoss: routeSeconds - 10,
        routeSeconds,
      }),
    ).toBe(10);
    expect(
      cityRouteTime({
        bossPractice: true,
        arriving: false,
        introTime: 2.6,
        untilBoss: 0,
        routeSeconds,
      }),
    ).toBe(routeSeconds);
  });
});

describe("simSlices", () => {
  it("keeps the remainder of a frame instead of dropping it at 50ms", () => {
    expect(simSlices(67)).toEqual({ slices: [50, 17], remainderMs: 0 });
    expect(simSlices(16)).toEqual({ slices: [16], remainderMs: 0 });
  });

  it("caps a hitch at three slices and carries the rest", () => {
    const hitch = simSlices(200);
    expect(hitch).toEqual({ slices: [50, 50, 50], remainderMs: 50 });
    expect(simSlices(10, hitch.remainderMs)).toEqual({ slices: [50, 10], remainderMs: 0 });
  });
});

describe("Glass Meridian", () => {
  it("runs for 400 seconds before the boss and visits each district in order", () => {
    expect(routeSeconds).toBe(400);
    expect([0, 80, 160, 240, 320].map((time) => routeSection(time).sector)).toEqual([
      "Neon Port",
      "Switchyard",
      "Lower Valley",
      "Arc Reactor",
      "Crown Gate",
    ]);
    expect(routeSection(239.99).sector).toBe("Lower Valley");
  });

  it("descends smoothly, gives each obstacle a clear lane, and clears before climbing", () => {
    expect([159, 160, 165, 170, 230, 235, 240, 241].map(valleyDescent)).toEqual([0, 0, 0.5, 1, 1, 0.5, 0, 0]);
    expect(activeObstacles(valleyStart)).toHaveLength(0);
    expect(activeObstacles(valleyEnd - 10)).toHaveLength(0);
    for (const obstacle of valleyObstacles) {
      const safeX = obstacle.x < 180 ? 300 : 60;
      const time = obstacle.entry + 4;
      const y = obstacleY(obstacle, time);
      expect(hitsObstacle(obstacle, { x: safeX, y }, { x: safeX, y }, time, time + 0.05)).toBe(false);
      expect(hitsObstacle(obstacle, { x: obstacle.x, y }, { x: obstacle.x, y }, time, time + 0.05)).toBe(true);
    }
  });

  it("detects a scrolling obstacle sweeping through a stationary fighter", () => {
    const obstacle = valleyObstacles[0];
    const ship = { x: obstacle.x, y: 360 };
    expect(hitsObstacle(obstacle, ship, ship, obstacle.entry + 3.5, obstacle.entry + 4.5)).toBe(true);
  });
});
