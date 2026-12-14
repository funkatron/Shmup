import { describe, expect, it } from "vitest";
import { encounterStart, districtStarts, routeSeconds } from "./meridian";
import {
  blockDepth,
  cityStyle,
  convexHull,
  drawBlock,
  drawDepths,
  drawHaze,
  hazeClearance,
  laneHalfWidth,
  towerClearance,
  type Block,
  type DistrictKey,
  type Ground,
  type ScenerySketch,
} from "./scenery";

type Shape = {
  kind: "ground" | "prism" | "segments" | "overhead" | "tower";
  points: Ground[];
  height: number;
  color: number;
  alpha: number;
};

function record(block: Block, draw = drawBlock) {
  const shapes: Shape[] = [];
  const sketch: ScenerySketch = {
    ground: (points, fill, alpha) => shapes.push({ kind: "ground", points, height: 0, color: fill, alpha }),
    prism: (foot, height, tone) => shapes.push({ kind: "prism", points: foot, height, color: tone.roof, alpha: 1 }),
    segments: (pairs, height, color, alpha) =>
      shapes.push({ kind: "segments", points: pairs.flat(), height, color, alpha }),
    overhead: (points, height, fill) => shapes.push({ kind: "overhead", points, height, color: fill, alpha: 0.96 }),
    tower: (foot, height, tone) => shapes.push({ kind: "tower", points: foot, height, color: tone.roof, alpha: 1 }),
  };
  draw(sketch, block);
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

  it.each(districts)("draws the same %s block the same way every time, on the street and below it", (district) => {
    expect(record(block(district, 7))).toEqual(record(block(district, 7)));
    expect(record(block(district, 7), drawDepths)).toEqual(record(block(district, 7), drawDepths));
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

describe("parallax layers", () => {
  const offset = (b: Block, [x, v]: Ground) => Math.abs(x - (b.avenue + ((b.next - b.avenue) * v) / blockDepth));

  it.each(districts)("stands the %s's tall edge pieces well clear of the lane, every few blocks", (district) => {
    let count = 0;
    for (const id of blockIds) {
      const b = block(district, id);
      for (const tower of record(b).filter((shape) => shape.kind === "tower")) {
        count++;
        for (const point of tower.points)
          expect(offset(b, point), `${district} block ${id}`).toBeGreaterThanOrEqual(towerClearance);
      }
    }
    expect(count).toBeGreaterThanOrEqual(blockIds.length / 4);
  });

  it.each(districts)("gives the %s a deep layer that fills the view, low and dim", (district) => {
    for (const id of blockIds) {
      const b = block(district, id);
      const shapes = record(b, drawDepths);
      const floor = shapes[0];
      expect(floor.kind).toBe("ground");
      // Measured from the avenue, which the floor follows as it sways.
      const across = floor.points.map(([x, v]) => x - (b.avenue + ((b.next - b.avenue) * v) / blockDepth));
      expect(Math.min(...across)).toBeLessThanOrEqual(-300);
      expect(Math.max(...across)).toBeGreaterThanOrEqual(300);
      for (const shape of shapes) {
        expect(shape.height).toBeLessThanOrEqual(25);
        // Lines and lit spots below stay dimmer than the street's edges: brightest channel times opacity.
        if (shape.kind === "segments" || (shape.kind === "ground" && shape !== floor)) {
          const brightest = Math.max(shape.color >> 16, (shape.color >> 8) & 255, shape.color & 255) / 255;
          expect(brightest * shape.alpha, `${district} block ${id}`).toBeLessThanOrEqual(0.4);
        }
      }
    }
  });

  it.each(districts)("drifts the %s haze dark and translucent, off the middle of the lane", (district) => {
    let puffs = 0;
    for (const id of blockIds) {
      const b = block(district, id);
      for (const puff of record(b, drawHaze)) {
        puffs++;
        expect(puff.alpha).toBeLessThan(0.6);
        for (const point of puff.points) expect(offset(b, point)).toBeGreaterThanOrEqual(hazeClearance);
      }
    }
    expect(puffs).toBeGreaterThanOrEqual(blockIds.length / 4);
  });

  it("leaves the lane open over the deep layer: water you can see into, and gaps between the viaduct decks", () => {
    const water = record(block("port", 3)).find((shape) => shape.kind === "ground")!;
    expect(water.alpha).toBeLessThan(1);
    const decks = record(block("yard", 3)).filter((shape) => shape.kind === "ground" && shape.alpha === 1);
    const deckWidth = decks.reduce((sum, deck) => sum + Math.abs(deck.points[1][0] - deck.points[0][0]), 0);
    expect(deckWidth).toBeLessThan(laneHalfWidth * 2 * 0.7);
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
