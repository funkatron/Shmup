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
  bridgeReach,
  highOverhead,
  laneHalfWidth,
  moverPositions,
  movers,
  overheadFade,
  overheadFadeSeconds,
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

  it.each(["yard", "crown"] as const)(
    "bridges the %s from edge to edge, high up, with open gaps to see the fighter through",
    (district) => {
      const bridges = blockIds
        .map((id) => record(block(district, id)).filter((shape) => shape.kind === "overhead"))
        .filter((shapes) => shapes.length);
      expect(bridges.length).toBeGreaterThan(0);
      const width = ({ points }: Shape) => Math.max(...points.map(([x]) => x)) - Math.min(...points.map(([x]) => x));
      const depth = ({ points }: Shape) => Math.abs(points[2][1] - points[0][1]);
      for (const shapes of bridges) {
        const spans = shapes.filter((shape) => width(shape) >= 2 * 280);
        expect(spans.length).toBeGreaterThan(0);
        const [first] = shapes;
        const v = shapes.flatMap(({ points }) => points.map((point) => point[1]));
        const bridgeDepth = Math.max(...v) - Math.min(...v);
        // Pieces that run the whole way across leave most of its depth to the spaced sleepers.
        expect(spans.reduce((sum, span) => sum + depth(span), 0)).toBeLessThan(bridgeDepth / 2);
        const sleepers = shapes.filter((shape) => shape.height === first.height && width(shape) < 20);
        // Along one edge, since the sleepers slant with the avenue.
        const along = ({ points }: Shape) => Math.abs(points[1][0] - points[0][0]);
        expect(sleepers.reduce((sum, sleeper) => sum + along(sleeper), 0)).toBeLessThan(2 * bridgeReach * 0.6);
        // Far above the street, where perspective sweeps it past faster than the ground.
        for (const { height } of shapes) expect(height).toBeGreaterThan(150);
      }
    },
  );

  it("leaves the sky over a Warden's hangar open", () => {
    for (const district of ["yard", "crown"] as const)
      for (const id of blockIds) {
        const shapes = record({ ...block(district, id), openSky: true });
        expect(shapes.some(({ kind }) => kind === "overhead")).toBe(false);
      }
  });

  it("raises the Neon Port's cranes as high as the Switchyard's bridge, on towers that reach them", () => {
    const cranes = blockIds
      .map((id) => record(block("port", id)))
      .filter((shapes) => shapes.some((shape) => shape.kind === "overhead"));
    expect(cranes.length).toBeGreaterThan(0);
    for (const shapes of cranes) {
      const boom = Math.max(...shapes.filter(({ kind }) => kind === "overhead").map(({ height }) => height));
      expect(boom).toBe(highOverhead);
      expect(shapes.some(({ kind, height }) => kind === "prism" && height === boom)).toBe(true);
    }
  });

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

describe("moving parts", () => {
  const offset = (b: Block, [x, v]: Ground) => x - (b.avenue + ((b.next - b.avenue) * v) / blockDepth);
  const drawMover = (mover: (typeof movers)[number], id: number, v: number, index: number) => {
    const shapes: Shape[] = [];
    const sketch: ScenerySketch = {
      ground: (points, fill, alpha) => shapes.push({ kind: "ground", points, height: 0, color: fill, alpha }),
      prism: (foot, height, tone) => shapes.push({ kind: "prism", points: foot, height, color: tone.roof, alpha: 1 }),
      segments: (pairs, height, color, alpha) =>
        shapes.push({ kind: "segments", points: pairs.flat(), height, color, alpha }),
      overhead: (points, height, fill) => shapes.push({ kind: "overhead", points, height, color: fill, alpha: 0.96 }),
      tower: (foot, height, tone) => shapes.push({ kind: "tower", points: foot, height, color: tone.roof, alpha: 1 }),
    };
    const b = block(mover.district, id);
    mover.draw(sketch, b, v, index);
    return { b, shapes };
  };

  it("places a mover's instances a period apart, carried by the ground and their own travel", () => {
    const before = moverPositions(1000, 0, 25, -480, 384);
    expect(before.every(({ y }) => y >= -480 && y < 384)).toBe(true);
    expect(before.length).toBe(Math.round(864 / 25));
    for (let k = 1; k < before.length; k++) expect(before[k - 1].y - before[k].y).toBeCloseTo(25);
    // One second later the ground has scrolled 62 and a train running toward the viewer has gone 55 further.
    const after = moverPositions(1062, 55, 25, -480, 384);
    const wagon = before[10];
    expect(after.find(({ index }) => index === wagon.index)!.y).toBeCloseTo(wagon.y + 62 + 55);
  });

  it("gives every district something on the move", () => {
    for (const district of districts) expect(movers.some((mover) => mover.district === district)).toBe(true);
  });

  it("keeps everything that moves through the lane low, and everything below dim", () => {
    for (const mover of movers) {
      for (let index = -40; index < 40; index++) {
        const { shapes } = drawMover(mover, 5, 48, index);
        for (const shape of shapes) {
          if (shape.kind === "prism") expect(shape.height).toBeLessThanOrEqual(4);
          expect(["tower", "overhead"]).not.toContain(shape.kind);
          if (mover.layer === "deep") {
            const brightest = Math.max(shape.color >> 16, (shape.color >> 8) & 255, shape.color & 255) / 255;
            expect(brightest * shape.alpha).toBeLessThanOrEqual(0.4);
          }
        }
      }
    }
  });

  it("runs freight wagons on their track, with the locomotive's lamp at the front", () => {
    const trains = movers.filter((mover) => mover.district === "yard" && mover.layer === "street");
    expect(trains.length).toBeGreaterThan(0);
    for (const train of trains) {
      let lamps = 0;
      for (let index = 0; index < 64; index++) {
        const { b, shapes } = drawMover(train, 5, 48, index);
        const wagon = shapes.find((shape) => shape.kind === "prism");
        if (!wagon) continue;
        const track =
          (Math.min(...wagon.points.map((p) => offset(b, p))) + Math.max(...wagon.points.map((p) => offset(b, p)))) / 2;
        const lamp = shapes.find((shape) => shape.kind === "segments");
        if (!lamp) continue;
        lamps++;
        // The lamp sits on the track at the end facing the way the train runs.
        expect(offset(b, lamp.points[0]) + 3).toBeCloseTo(track);
        expect(Math.sign(lamp.points[0][1] - 48)).toBe(Math.sign(train.speed));
      }
      expect(lamps).toBeGreaterThan(0);
    }
  });

  it("keeps the harbour's boats in the channel", () => {
    for (const mover of movers.filter((m) => m.district === "port")) {
      for (let index = 0; index < 40; index++) {
        const { b, shapes } = drawMover(mover, 5, 48, index);
        for (const shape of shapes.filter((s) => s.kind === "prism")) {
          for (const point of shape.points) expect(Math.abs(offset(b, point))).toBeLessThanOrEqual(80);
        }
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
  it("shows the filled scenery unless the link asks for ?backgrounds=old", () => {
    expect(cityStyle(null)).toBe("volumes");
    expect(cityStyle("new")).toBe("volumes");
    expect(cityStyle("")).toBe("volumes");
    expect(cityStyle("old")).toBe("traced");
  });

  it("starts a practice run at a district, the boss, or the beginning", () => {
    for (const district of districtStarts) expect(encounterStart(district.id)).toBe(district.time);
    expect(encounterStart("boss")).toBe(routeSeconds);
    expect(encounterStart(null)).toBe(0);
    expect(encounterStart("nowhere")).toBe(0);
  });
});

describe("overhead scenery in the boss fight", () => {
  // Runs the fade at 60 frames per second for `seconds`.
  const run = (start: number, bossOnScreen: boolean, seconds: number) => {
    let fade = start;
    for (let t = 0; t < seconds; t += 1 / 60) fade = overheadFade(fade, bossOnScreen, 1 / 60);
    return fade;
  };

  it("stays shown with no boss", () => {
    expect(run(0, false, 5)).toBe(0);
  });

  it("fades out while the boss arrives, and is gone once the fade has run", () => {
    expect(run(0, true, overheadFadeSeconds / 2)).toBeCloseTo(0.5, 1);
    expect(run(0, true, overheadFadeSeconds + 0.1)).toBe(1);
  });

  it("stays gone for the rest of the fight", () => {
    expect(run(1, true, 30)).toBe(1);
  });

  it("fades back once the boss is gone", () => {
    expect(run(1, false, overheadFadeSeconds + 0.1)).toBe(0);
  });

  it("does not move while paused", () => {
    expect(overheadFade(0.4, true, 0)).toBe(0.4);
    expect(overheadFade(0.4, false, 0)).toBe(0.4);
  });
});
