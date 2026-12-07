import { describe, expect, it } from "vitest";
import { valleyStart } from "./meridian";
import { obstacleField, obstacleShift, valleyObstacles } from "./valley";
import { isValleyFlyIn, valleyCamera, valleyDive, valleySteeringReturn } from "./valley-camera";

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
