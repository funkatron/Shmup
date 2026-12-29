import { describe, expect, it } from "vitest";
import {
  drawFlak,
  drawGunboat,
  drawSam,
  drawTank,
  drawTrainCar,
  type GroundInk,
  type GroundPose,
  type GunPose,
} from "./ground-art";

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
