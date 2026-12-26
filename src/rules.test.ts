import { crownStart, routeSection, routeSeconds, valleyEnd, valleyStart } from "./meridian";
import { activeObstacles, hitsObstacle, obstacleY, valleyDescent, valleyObstacles } from "./valley";
import { describe, expect, it } from "vitest";
import { superWardenRules } from "./super-warden";
import { bastionGunHp, cannonRestSteps, cityRouteTime, hullHalfWidth, fixedSteps, simStepMs } from "./rules";

describe("durability", () => {
  it("gives the Super Warden 1000 HP from Edward's 2026-12-18 Tune run, and each Bastion gun 4 HP", () => {
    expect(superWardenRules.hp).toBe(1000);
    expect(bastionGunHp).toBe(4);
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

describe("fixedSteps", () => {
  /** Runs frames of the given lengths in turn: the steps each ran, and the time still carried at the end. */
  const fly = (frames: number, ...lengths: number[]) => {
    const steps: number[] = [];
    let carried = 0;
    for (let frame = 0; frame < frames; frame++) {
      const result = fixedSteps(lengths[frame % lengths.length], carried);
      expect(result.remainderMs).toBeGreaterThanOrEqual(0);
      carried = result.remainderMs;
      steps.push(result.steps);
    }
    return { steps, carried };
  };
  const total = (steps: number[]) => steps.reduce((sum, count) => sum + count, 0);

  it("runs one step a frame at 60 fps and carries nothing", () => {
    expect(fixedSteps(16.667)).toEqual({ steps: 1, remainderMs: 0 });
  });

  it("runs one step every frame when the browser rounds frame times to a millisecond", () => {
    expect(new Set(fly(600, 16, 17).steps)).toEqual(new Set([1]));
    expect(new Set(fly(600, 17, 17, 16).steps)).toEqual(new Set([1]));
  });

  it("steps every other frame on a 120 Hz screen", () => {
    expect(fly(6, 8.333).steps).toEqual([0, 1, 0, 1, 0, 1]);
  });

  it("keeps up with the clock at 40 fps", () => {
    const { steps } = fly(600, 25);
    expect(steps.slice(0, 4)).toEqual([1, 2, 1, 2]);
    expect(Math.abs(total(steps) * simStepMs - 600 * 25)).toBeLessThanOrEqual(simStepMs);
  });

  it("runs two steps a frame at 30 fps", () => {
    expect(new Set(fly(60, 33.333).steps)).toEqual(new Set([2]));
  });

  it("caps a long hitch at nine steps and works through the rest", () => {
    const hitch = fixedSteps(1000);
    expect(hitch.steps).toBe(9);
    expect(hitch.remainderMs).toBeCloseTo(850);
    expect(fixedSteps(16.667, hitch.remainderMs).steps).toBe(9);
  });

  it("runs nothing for a frame of no time", () => {
    expect(fixedSteps(0)).toEqual({ steps: 0, remainderMs: 0 });
  });
});

describe("Glass Meridian", () => {
  it("runs for 440 seconds before the boss and visits each district in order", () => {
    expect(routeSeconds).toBe(440);
    expect([0, 120, 200, 280, 360].map((time) => routeSection(time).sector)).toEqual([
      "Neon Port",
      "Switchyard",
      "Lower Valley",
      "Arc Reactor",
      "Crown Gate",
    ]);
    expect(routeSection(279.99).sector).toBe("Lower Valley");
  });

  it("descends smoothly, gives each obstacle a clear lane, and clears before climbing", () => {
    expect([199, 200, 205, 210, 270, 275, 280, 281].map(valleyDescent)).toEqual([0, 0, 0.5, 1, 1, 0.5, 0, 0]);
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
