import { describe, expect, it } from "vitest";
import { encounterStart, districtStarts, routeSeconds } from "./meridian";
import {
  blockDepth,
  cityStyle,
  convexHull,
  drawBlock,
  laneHalfWidth,
  type Block,
  type DistrictKey,
  type Ground,
  type ScenerySketch,
} from "./scenery";

type Shape = { kind: "ground" | "prism" | "segments" | "overhead"; points: Ground[]; height: number; color: number };

function record(block: Block) {
  const shapes: Shape[] = [];
  const sketch: ScenerySketch = {
    ground: (points, fill) => shapes.push({ kind: "ground", points, height: 0, color: fill }),
    prism: (foot, height, tone) => shapes.push({ kind: "prism", points: foot, height, color: tone.roof }),
    segments: (pairs, height, color) => shapes.push({ kind: "segments", points: pairs.flat(), height, color }),
    overhead: (points, height, fill) => shapes.push({ kind: "overhead", points, height, color: fill }),
  };
  drawBlock(sketch, block);
  return shapes;
}

// The avenue sways as the city does, so each block's near edge meets the next block's far edge.
const avenueAt = (id: number) => 28 * Math.sin(id * 0.42);
const block = (district: DistrictKey, id: number, phase = 3): Block => ({
  id,
  district,
  accent: 0x77aaf6,
  avenue: avenueAt(id),
  next: avenueAt(id - 1),
  phase,
});
const districts: DistrictKey[] = ["port", "yard", "valley", "reactor", "crown"];
const blockIds = Array.from({ length: 40 }, (_, k) => k - 10);

describe("district scenery", () => {
  it.each(districts)("keeps tall %s shapes out of the flight lane", (district) => {
    for (const id of blockIds) {
      const b = block(district, id);
      for (const shape of record(b).filter((s) => s.kind === "prism" && s.height > 4)) {
        for (const [x, v] of shape.points) {
          const avenue = b.avenue + ((b.next - b.avenue) * v) / blockDepth;
          expect(Math.abs(x - avenue), `${district} block ${id}`).toBeGreaterThanOrEqual(laneHalfWidth);
        }
      }
    }
  });

  it.each(districts)("draws the same %s block the same way every time", (district) => {
    expect(record(block(district, 7))).toEqual(record(block(district, 7)));
  });

  it("gives the port, switchyard and Crown Gate an overhead piece within a few blocks, and none to the valley", () => {
    const overheads = (district: DistrictKey) =>
      blockIds.filter((id) => record(block(district, id)).some((shape) => shape.kind === "overhead")).length;
    expect(overheads("port")).toBeGreaterThan(0);
    expect(overheads("yard")).toBeGreaterThan(0);
    expect(overheads("crown")).toBeGreaterThan(0);
    expect(overheads("valley")).toBe(0);
  });

  it("joins the valley's rock strata seamlessly from block to block", () => {
    const strata = (id: number) => record(block("valley", id)).filter((shape) => shape.kind === "prism");
    for (const id of blockIds) {
      const here = strata(id);
      const nearer = strata(id - 1);
      here.forEach((terrace, k) => {
        // The near inner corner of this block is the far inner corner of the block below it.
        expect(terrace.points[3][0]).toBeCloseTo(nearer[k].points[0][0]);
      });
    }
  });

  it("gives every district its own look", () => {
    const signature = (district: DistrictKey) =>
      new Set(blockIds.flatMap((id) => record(block(district, id)).map((shape) => `${shape.kind}:${shape.color}`)));
    for (const a of districts) {
      for (const b of districts) {
        if (a < b) expect(signature(a), `${a} vs ${b}`).not.toEqual(signature(b));
      }
    }
  });
});

describe("convex hull", () => {
  it("wraps a projected box and its roof in one outline", () => {
    const hull = convexHull([
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [5, 5],
      [12, -3],
    ]);
    // (10, 0) and (5, 5) fall inside the corner that (12, -3) pushes out.
    expect(hull).toHaveLength(4);
    expect(hull).toContainEqual([12, -3]);
    expect(hull).not.toContainEqual([10, 0]);
    expect(hull).not.toContainEqual([5, 5]);
  });
});

describe("preview switches", () => {
  it("turns on the filled scenery only for ?backgrounds=new", () => {
    expect(cityStyle("new")).toBe("volumes");
    expect(cityStyle(null)).toBe("traced");
    expect(cityStyle("old")).toBe("traced");
  });

  it("starts a practice run at a district, the boss, or the beginning", () => {
    for (const district of districtStarts) expect(encounterStart(district.id)).toBe(district.time);
    expect(encounterStart("boss")).toBe(routeSeconds);
    expect(encounterStart(null)).toBe(0);
    expect(encounterStart("nowhere")).toBe(0);
  });
});
