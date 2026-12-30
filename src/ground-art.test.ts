import { describe, expect, it } from "vitest";
import {
  drawFlak,
  drawGunboat,
  drawSam,
  drawTank,
  drawTrainCar,
  kindLiveries,
  liveries,
  liveryOf,
  type GroundInk,
  type Livery,
  type GroundPose,
  type GunPose,
} from "./ground-art";
import { groundEntries } from "./ground-script";

const gun: GunPose = { aim: 1.2, charge: 0, recoil: 0 };
const pose: GroundPose = {
  x: 0,
  y: 0,
  heading: Math.PI / 2,
  scale: 1,
  project: (x, y, height) => ({ x, y: y - height * 0.4 }),
};
const models: Record<string, (ink: GroundInk, at: GroundPose, how: GunPose) => void> = {
  flak: (ink, at, how) => drawFlak(ink, at, 0, how, 1),
  tank: (ink, at, how) => drawTank(ink, at, how, 1),
  "SAM, stowed": (ink, at) => drawSam(ink, at, { rack: 0, spent: 0, roll: 0, time: 1 }),
  "SAM, raised": (ink, at) => drawSam(ink, at, { rack: 1, spent: 1, roll: 0, time: 1 }),
  gunboat: (ink, at, how) => drawGunboat(ink, at, how, 1),
  engine: (ink, at, how) => drawTrainCar(ink, at, "engine", how, 1),
  "gun car": (ink, at, how) => drawTrainCar(ink, at, "guns", how, 1),
  "cannon car": (ink, at, how) => drawTrainCar(ink, at, "cannon", how, 1),
};

/** What a model draws: every point it touches, and every colour it uses. */
function drawn(draw: (typeof models)[string], at: GroundPose = pose, how: GunPose = gun) {
  const points: { x: number; y: number }[] = [];
  const colors = new Set<number>();
  const ink: GroundInk = {
    fillStyle: (color) => colors.add(color),
    lineStyle: (_width, color) => colors.add(color),
    fillPoints: (shape) => points.push(...shape),
    strokePoints: (shape) => points.push(...shape),
    fillCircle: (x, y) => points.push({ x, y }),
    lineBetween: (x1, y1, x2, y2) => points.push({ x: x1, y: y1 }, { x: x2, y: y2 }),
  };
  draw(ink, at, how);
  return { points, colors };
}

describe("ground enemy models", () => {
  for (const [name, draw] of Object.entries(models)) {
    it(`draw the ${name} about where it stands, wherever that is`, () => {
      const here = drawn(draw).points;
      const there = drawn(draw, { ...pose, x: 40, y: -25 }).points;
      expect(here.length).toBeGreaterThan(50);
      here.forEach(({ x, y }, i) => {
        expect(Math.hypot(x, y)).toBeLessThan(100);
        expect(there[i].x).toBeCloseTo(x + 40);
        expect(there[i].y).toBeCloseTo(y - 25);
      });
    });

    it(`lights the ${name} up when it is hit`, () => {
      const usual = [...drawn(draw).colors];
      const lit = drawn(draw, { ...pose, hit: true }).colors;
      expect(usual.filter((color) => !lit.has(color)).length).toBeGreaterThan(usual.length / 2);
    });
  }

  it("glow at the muzzle only while a gun charges", () => {
    for (const name of ["flak", "tank", "gunboat", "gun car", "cannon car"]) {
      const idle = drawn(models[name]).points.length;
      expect(drawn(models[name], pose, { ...gun, charge: 1 }).points.length).toBeGreaterThan(idle);
    }
  });
});

// Edward, 2026-12-29: "We should vary colors of the ground vehicles much more. Orange gets boring."
describe("ground enemy paint", () => {
  const names = Object.keys(liveries) as Livery[];

  it("comes in at least eight liveries with edges all of different colours", () => {
    expect(names.length).toBeGreaterThanOrEqual(8);
    expect(new Set(names.map((name) => liveries[name].edge)).size).toBe(names.length);
  });

  it("paints the same model in different colours, in the same place, and leaves rust as it was", () => {
    const rust = drawn(models.tank);
    expect(drawn(models.tank, { ...pose, livery: "rust" }).colors).toEqual(rust.colors);
    for (const livery of names.filter((name) => name !== "rust")) {
      const painted = drawn(models.tank, { ...pose, livery });
      expect(painted.points).toEqual(rust.points);
      expect(painted.colors).toContain(liveries[livery].edge);
      expect(painted.colors).not.toContain(liveries.rust.edge);
    }
  });

  it("gives every kind but a train's cars three liveries or more, taken in turn", () => {
    for (const kind of ["flak", "tank", "sam", "gunboat"] as const) {
      const worn = kindLiveries[kind];
      expect(new Set(worn).size).toBeGreaterThanOrEqual(3);
      worn.forEach((livery, count) => expect(liveryOf(kind, count)).toBe(livery));
      expect(liveryOf(kind, worn.length)).toBe(worn[0]);
    }
    const cars = [liveryOf("engine", 0), liveryOf("guns", 0), liveryOf("cannon", 0)];
    expect(new Set(cars).size).toBe(3);
  });

  it("is orange for no more than one unit in ten of the whole route", () => {
    const counts: Record<string, number> = {};
    const worn = groundEntries.map(({ kind }) =>
      liveryOf(kind, counts[kind] === undefined ? (counts[kind] = 0) : ++counts[kind]),
    );
    expect(worn.filter((livery) => livery === "rust").length).toBeLessThanOrEqual(worn.length / 10);
    expect(new Set(worn).size).toBeGreaterThanOrEqual(7);
  });
});
