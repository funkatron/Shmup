import { describe, expect, it } from "vitest";
import {
  aftermath,
  aftermathSeconds,
  buildingHp,
  buildingPoints,
  collapse,
  collapseSeconds,
  debrisSeconds,
  obstacleField,
  obstacleY,
  ValleyBuildings,
  valleyObstacles,
} from "./valley";

const first = (kind: string) => valleyObstacles.find((obstacle) => obstacle.kind === kind)!;

describe("destructible buildings", () => {
  it("brings a tower down on the hit that takes its last hit point, once", () => {
    const buildings = new ValleyBuildings();
    const tower = first("tower");
    for (let i = 0; i < buildingHp - 1; i++) expect(buildings.damage(tower, 1, 200)).toBe(false);
    expect(buildings.standing(tower)).toBe(true);
    expect(buildings.damage(tower, 1, 200)).toBe(true);
    expect(buildings.standing(tower)).toBe(false);
    expect(buildings.damage(tower, 3, 201)).toBe(false);
  });

  it("counts missile damage the same way as cannon damage", () => {
    const buildings = new ValleyBuildings();
    const hangar = first("hangar");
    expect(buildings.damage(hangar, buildingHp - 3, 200)).toBe(false);
    expect(buildings.damage(hangar, 3, 200)).toBe(true);
  });

  it("never damages a pylon", () => {
    const buildings = new ValleyBuildings();
    const pylon = first("pylon");
    expect(buildings.damage(pylon, 1000, 200)).toBe(false);
    expect(buildings.standing(pylon)).toBe(true);
    expect(buildingPoints.pylon).toBeUndefined();
  });

  it("scores a tower above a hangar", () => {
    expect(buildingPoints.tower).toBe(500);
    expect(buildingPoints.hangar).toBe(300);
  });

  it("starts a new flight with every building standing", () => {
    const buildings = new ValleyBuildings();
    buildings.damage(first("tower"), buildingHp, 200);
    buildings.reset();
    expect(buildings.standing(first("tower"))).toBe(true);
  });
});

describe("a fallen building stops blocking", () => {
  const tower = first("tower");
  // A moment when the tower is on screen, and a vertical path straight through its roof.
  const time = tower.entry + 2;
  const y = obstacleY(tower, time);
  const through = [
    { x: tower.x, y: y + 80 },
    { x: tower.x, y: y - 80 },
  ] as const;

  it("is hit while standing", () => {
    const field = obstacleField(time, time, 0, 0, new ValleyBuildings());
    expect(field.obstacles).toContain(tower);
    expect(field.firstObstacle(...through, 2, 2, true)?.obstacle).toBe(tower);
  });

  it("is passed through once it has fallen", () => {
    const buildings = new ValleyBuildings();
    buildings.damage(tower, buildingHp, time - 1);
    const field = obstacleField(time, time, 0, 0, buildings);
    expect(field.obstacles).not.toContain(tower);
    expect(field.firstObstacle(...through, 2, 2, true)?.obstacle).not.toBe(tower);
  });

  it("reports how long ago a building fell, for the collapse", () => {
    const buildings = new ValleyBuildings();
    buildings.damage(tower, buildingHp, 200);
    expect(buildings.fallenFor(tower, 200.5)).toBeCloseTo(0.5);
    expect(buildings.fallenFor(first("hangar"), 200.5)).toBeUndefined();
  });
});

describe("collapse", () => {
  it("flashes at once, then sinks fully into rubble by the end", () => {
    expect(collapse(0).flash).toBeCloseTo(1);
    expect(collapse(0).sink).toBeCloseTo(0);
    expect(collapse(collapseSeconds).sink).toBeCloseTo(1);
    expect(collapse(collapseSeconds).done).toBe(true);
    expect(collapse(collapseSeconds / 2).done).toBe(false);
  });

  it("sinks steadily and never rises", () => {
    let last = -1;
    for (let age = 0; age <= collapseSeconds + 0.2; age += 0.05) {
      const { sink } = collapse(age);
      expect(sink).toBeGreaterThanOrEqual(last);
      expect(sink).toBeLessThanOrEqual(1);
      last = sink;
    }
  });
});

describe("aftermath", () => {
  it("outlasts the sink, so the fall keeps reading after the roof is down", () => {
    expect(collapse(collapseSeconds).done).toBe(true);
    expect(aftermath(collapseSeconds).over).toBe(false);
    expect(aftermath(collapseSeconds).dust).toBeGreaterThan(0.3);
    expect(aftermath(collapseSeconds + aftermathSeconds).over).toBe(true);
  });

  it("raises the plume without ever sinking it, and clears the dust by the end", () => {
    let lastRise = -1;
    for (let age = 0; age <= collapseSeconds + aftermathSeconds + 0.2; age += 0.05) {
      const { rise, dust } = aftermath(age);
      expect(rise).toBeGreaterThanOrEqual(lastRise);
      expect(dust).toBeGreaterThanOrEqual(0);
      expect(dust).toBeLessThanOrEqual(1);
      lastRise = rise;
    }
    expect(aftermath(0).dust).toBe(0);
    expect(aftermath(collapseSeconds + aftermathSeconds).dust).toBeCloseTo(0);
  });

  it("lands the debris and fades it out by the time it lands", () => {
    expect(aftermath(0).debrisFade).toBeCloseTo(1);
    expect(aftermath(debrisSeconds / 2).debris).toBeCloseTo(0.5);
    expect(aftermath(debrisSeconds).debrisFade).toBe(0);
  });

  it("lights embers only once the roof is down", () => {
    expect(aftermath(collapseSeconds / 2).embers).toBe(0);
    expect(aftermath(collapseSeconds).embers).toBeGreaterThan(0);
    expect(aftermath(collapseSeconds + aftermathSeconds).embers).toBeCloseTo(0);
  });
});
