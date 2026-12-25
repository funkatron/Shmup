import { describe, expect, it } from "vitest";
import { valleyStart } from "./meridian";
import {
  obstacleField,
  obstacleFootprint,
  obstacleShift,
  obstacleY,
  terrainHitCost,
  valleyHitPenalty,
  valleyObstacles,
} from "./valley";
import {
  isValleyFlyIn,
  valleyCamera,
  valleyCameraTravel,
  valleyDive,
  valleyFlightPose,
  flyInPrompt,
  flyInPrompts,
  valleySteeringReturn,
} from "./valley-camera";

describe("valley camera", () => {
  it("moves rooflines farther than the street as the pilot sweeps across", () => {
    const time = valleyStart + 14;
    const left = valleyCamera(time, 1, 80);
    const right = valleyCamera(time, 1, 280);
    const lateralTravel = (height: number) => left.project(110, 130, height).x - right.project(110, 130, height).x;
    expect(lateralTravel(0)).toBeGreaterThan(0);
    expect(lateralTravel(86)).toBeGreaterThan(lateralTravel(0));
    expect(obstacleShift(80)).toBeGreaterThan(0);
    expect(obstacleShift(280)).toBeLessThan(0);
  });

  it("keeps everything standing on one spot on one line as the pilot sweeps across", () => {
    for (const shipX of [80, 180, 280]) {
      const camera = valleyCamera(valleyStart + 14, 1, shipX);
      // A point at its own plane's height is where it was drawn; the street under it matches streetBelow.
      const onPlane = camera.atHeight(120, 200, 54, 54);
      expect(onPlane.x).toBeCloseTo(120, 6);
      expect(onPlane.y).toBeCloseTo(200, 6);
      expect(camera.atHeight(120, 200, 54, 0)).toEqual(camera.streetBelow(120, 200, 54));
      // Street, plane and a tip above are collinear on screen: one straight vertical spire.
      const foot = camera.atHeight(120, 200, 54, 0);
      const tip = camera.atHeight(120, 200, 54, 170);
      const cross = (onPlane.x - foot.x) * (tip.y - foot.y) - (onPlane.y - foot.y) * (tip.x - foot.x);
      expect(cross).toBeCloseTo(0, 4);
    }
  });

  it("shows more facade as the camera pitches into the descent", () => {
    const distance = (pitchProgress: number) => {
      const base = valleyCamera(valleyStart + 14, pitchProgress, 180).streetBelow(180, 210, 86);
      return Math.hypot(base.x - 180, base.y - 210);
    };
    expect(distance(0.5)).toBeGreaterThan(distance(0));
    expect(distance(0.5)).toBeGreaterThan(distance(1));
  });

  it("peaks during entry and settles before the first solid roof", () => {
    expect(valleyDive(valleyStart - 1)).toBe(0);
    expect(valleyDive(valleyStart + 3.5)).toBe(1);
    expect(valleyDive(valleyStart + 6)).toBeGreaterThan(0);
    expect(valleyDive(valleySteeringReturn)).toBe(0);
    expect(isValleyFlyIn(valleyStart - 0.01)).toBe(false);
    expect(isValleyFlyIn(valleyStart)).toBe(true);
    expect(isValleyFlyIn(valleySteeringReturn)).toBe(true);
    expect(isValleyFlyIn(valleyObstacles[0].entry)).toBe(false);
    expect(valleyDive(valleyObstacles[0].entry)).toBe(0);
  });

  it("orbits the fighter, pitches its nose down and increases thrust before handing back steering", () => {
    const broadside = valleyFlightPose(valleyStart + 2.8);
    const powered = valleyFlightPose(valleyStart + 4.1);
    const pullback = valleyFlightPose(valleyStart + 6.0);
    expect(powered.thrust).toBeGreaterThan(broadside.thrust);
    expect(powered.noseDown).toBeGreaterThan(broadside.noseDown);
    expect(pullback.yaw).toBeGreaterThan(powered.yaw);
    const settled = valleyFlightPose(valleySteeringReturn);
    expect(settled.thrust).toBe(0);
    expect(settled.noseDown).toBe(0);
    expect(settled.pitch).toBe(Math.PI / 2);
  });

  it("surges the city camera forward without reversing the flight or shifting the route", () => {
    expect(valleyCameraTravel(valleyStart + 4.4)).toBeGreaterThan(130);
    expect(valleyCameraTravel(valleySteeringReturn)).toBe(0);
    for (let t = 0; t < 10; t += 0.05) {
      const travel = (valleyCameraTravel(valleyStart + t + 0.05) - valleyCameraTravel(valleyStart + t)) / 0.05;
      expect(62 + travel).toBeGreaterThan(0);
    }
  });
});

describe("valley cover", () => {
  const obstacle = valleyObstacles[0];
  const time = obstacle.entry + 3.5;

  it("finds the first crossing from either direction and leaves a clear lane", () => {
    const { firstContact } = obstacleField(time, time);
    expect(firstContact({ x: 79, y: 230 }, { x: 79, y: 380 })).toBeCloseTo(1 / 3);
    expect(firstContact({ x: 79, y: 380 }, { x: 79, y: 230 })).toBeCloseTo(52 / 150);
    expect(firstContact({ x: 280, y: 230 }, { x: 280, y: 380 })).toBeUndefined();
  });

  it("sweeps the roof with lateral camera movement for bodies and clips beams to the current edge", () => {
    const { firstContact } = obstacleField(time, time, 0, 18);
    const position = { x: 186, y: 304 };
    expect(firstContact(position, position)).toBeCloseTo(13 / 18);
    expect(firstContact({ x: 250, y: 304 }, { x: 150, y: 304 }, 0, 0, true)).toBeCloseTo(0.59);
    expect(firstContact(position, position, 8)).toBeCloseTo(5 / 18);
  });
});

describe("terrain hits", () => {
  it("cost the penalty, but never more than the score", () => {
    expect(terrainHitCost(10000, false)).toBe(valleyHitPenalty);
    expect(terrainHitCost(100, false)).toBe(100);
    expect(terrainHitCost(0, false)).toBe(0);
  });

  it("cost nothing while invulnerable", () => {
    expect(terrainHitCost(10000, true)).toBe(0);
  });
});

describe("an obstacle's footprint", () => {
  it("is centred on the obstacle and follows the sideways shift", () => {
    const obstacle = valleyObstacles[0];
    const time = obstacle.entry + 2;
    const box = obstacleFootprint(obstacle, time, 7);
    expect(box.x + box.width / 2).toBeCloseTo(obstacle.x + 7);
    expect(box.y + box.height / 2).toBeCloseTo(obstacleY(obstacle, time));
    expect(box).toMatchObject({ width: obstacle.width, height: obstacle.depth });
  });
});

describe("flyInPrompt", () => {
  it("names the descent, then tells the pilot to brace once steering returns, and is silent otherwise", () => {
    expect(flyInPrompt(valleyStart - 0.1, false)).toBeUndefined();
    expect(flyInPrompt(valleyStart, false)).toBe(flyInPrompts.descent);
    expect(flyInPrompt(valleySteeringReturn, false)).toBe(flyInPrompts.brace);
    expect(flyInPrompt(valleyStart + 10, false)).toBeUndefined();
  });

  it("stays silent while the fighter's opening arrival is still playing", () => {
    expect(flyInPrompt(valleyStart + 1, true)).toBeUndefined();
  });
});
