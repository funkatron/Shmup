// District scenery in the filled style of the newer airframes: dark solid volumes with a dim lit
// roof edge, one signature place per district, and a clear lane down the middle. Each 96-unit
// block is described here as plain shapes; `City` projects and paints them.

/** "traced" is the original glowing outline city; "volumes" is the filled district scenery. */
export type CityStyle = "traced" | "volumes";

/** `?backgrounds=new` turns on the filled district scenery; anything else keeps the traced city. */
export const cityStyle = (backgrounds: string | null): CityStyle => (backgrounds === "new" ? "volumes" : "traced");

export const blockDepth = 96;
/** Half-width of the flight lane, in world units either side of the avenue. Only ground detail and overhead pieces sit inside it. */
export const laneHalfWidth = 85;

export type DistrictKey = "port" | "yard" | "valley" | "reactor" | "crown";
/** A ground point: world x across the block and v, the distance into it toward the viewer. */
export type Ground = [x: number, v: number];
export type Tone = { wall: number; roof: number; edge: number; edgeAlpha: number };

export interface ScenerySketch {
  /** A flat shape on the ground. */
  ground(points: Ground[], fill: number, alpha: number, edge?: number, edgeAlpha?: number): void;
  /** A solid volume rising `height` from a convex footprint; `topScale` narrows its roof, as a cooling tower does. */
  prism(foot: Ground[], height: number, tone: Tone, topScale?: number): void;
  /** Separate line segments at a height, stroked together. */
  segments(pairs: [Ground, Ground][], height: number, color: number, alpha: number, width?: number): void;
  /** A band that crosses over the fighter at a height, like the old girders. */
  overhead(points: Ground[], height: number, fill: number, edge: number, edgeAlpha: number): void;
}

export type Block = {
  id: number;
  district: DistrictKey;
  /** The district colour, blended across a district border. */
  accent: number;
  /** The avenue centre at the block's far edge (v = 0) and near edge (v = 96). */
  avenue: number;
  next: number;
  /** Seconds of flight, for the few moving parts. */
  phase: number;
};

const background = 0x04060b;

export function mixColor(from: number, to: number, amount: number) {
  const channel = (shift: number) => {
    const a = (from >> shift) & 255;
    return Math.round(a + (((to >> shift) & 255) - a) * amount);
  };
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

/** A district's building tone: walls nearly black, roofs a shade lighter, edges a greyed accent. */
export function districtTone(accent: number, edgeAlpha = 0.5): Tone {
  return {
    wall: mixColor(accent, background, 0.9),
    roof: mixColor(accent, background, 0.8),
    edge: mixColor(accent, 0x9aa4b8, 0.25),
    edgeAlpha,
  };
}

/** A deterministic stream of numbers in [0, 1) for one block, so a block looks the same every time it is drawn. */
export function blockRandom(id: number, salt: number) {
  let seed = Math.imul(id + 1009, 2654435761) ^ Math.imul(salt + 17, 1597334677);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The convex hull of a set of screen points, for the silhouette of a projected volume. */
export function convexHull(points: number[][]) {
  const sorted = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: number[][] = [];
  const upper: number[][] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  for (const p of sorted.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

const circle = (center: Ground, radius: number, squash = 0.85, sides = 16): Ground[] =>
  Array.from({ length: sides }, (_, k) => {
    const angle = (k * Math.PI * 2) / sides;
    return [center[0] + radius * Math.cos(angle), center[1] + radius * squash * Math.sin(angle)];
  });

/** Draws one block of a district. */
export function drawBlock(sketch: ScenerySketch, block: Block) {
  // Positions follow the avenue as it sways, so the lane stays centred on it.
  const at = (dx: number, v: number): Ground => [block.avenue + ((block.next - block.avenue) * v) / blockDepth + dx, v];
  const rect = (x0: number, x1: number, v0: number, v1: number): Ground[] => [
    at(x0, v0),
    at(x1, v0),
    at(x1, v1),
    at(x0, v1),
  ];
  painters[block.district](sketch, block, at, rect);
}

type At = (dx: number, v: number) => Ground;
type Rect = (x0: number, x1: number, v0: number, v1: number) => Ground[];
type Painter = (sketch: ScenerySketch, block: Block, at: At, rect: Rect) => void;

const sides = [-1, 1] as const;

const painters: Record<DistrictKey, Painter> = {
  port(sketch, block, at, rect) {
    const random = blockRandom(block.id, 1);
    const { accent } = block;
    // The channel is the lane: dark water with a few ripples, lit quay edges either side.
    sketch.ground(rect(-80, 80, 0, blockDepth), 0x061722, 1);
    const ripples: [Ground, Ground][] = [];
    for (let k = 0; k < 4; k++) {
      const x = -70 + random() * 120;
      const v = random() * blockDepth;
      ripples.push([at(x, v), at(x + 8 + random() * 12, v)]);
    }
    sketch.segments(ripples, 0, 0x3d8aa6, 0.22);
    sketch.segments(
      sides.map((side) => [at(side * 80, 0), at(side * 80, blockDepth)]),
      1,
      accent,
      0.45,
    );
    // Container stacks on the quays, warehouses beyond them.
    const crates = [0x5a2a52, 0x22495a, 0x5a4625, 0x3a2a5a];
    for (const side of sides) {
      for (const v of [6, 36, 66]) {
        for (const column of [0, 1, 2]) {
          if (random() < 0.25) continue;
          const color = crates[Math.floor(random() * crates.length)];
          const x = side * (92 + column * 24);
          sketch.prism(rect(x, x + side * 20, v, v + 24), 6 + Math.floor(random() * 3) * 6, {
            wall: mixColor(color, background, 0.75),
            roof: mixColor(color, background, 0.45),
            edge: mixColor(color, 0xc0c8d8, 0.3),
            edgeAlpha: 0.4,
          });
        }
      }
      sketch.prism(rect(side * 172, side * 270, 10, 86), 28, districtTone(accent, 0.35));
      if (random() < 0.5) {
        const sign = [0xd169bf, 0x58c7d8, 0xf0a65a][Math.floor(random() * 3)];
        sketch.segments([[at(side * 180, 20), at(side * 180, 60)]], 28, sign, 0.55, 2);
      }
    }
    // A moored ferry, low and muted so it never reads as an enemy.
    if (block.id % 7 === 3) {
      const x = (block.id & 8 ? -1 : 1) * 52;
      sketch.prism([at(x - 12, 10), at(x + 12, 10), at(x + 15, 52), at(x, 76), at(x - 15, 52)], 4, {
        wall: 0x120d20,
        roof: 0x1d1530,
        edge: 0x8a6ab0,
        edgeAlpha: 0.55,
      });
    }
    // A gantry crane reaches over the water from one quay.
    if (block.id % 5 === 0) {
      const side = block.id & 2 ? -1 : 1;
      sketch.prism(rect(side * 96, side * 110, 40, 54), 70, districtTone(accent, 0.5));
      sketch.overhead(rect(side * 110, side * -40, 42, 52), 70, 0x0a0d18, accent, 0.5);
    }
  },

  yard(sketch, block, at, rect) {
    const random = blockRandom(block.id, 2);
    const { accent } = block;
    // Six tracks through the lane: ballast, ties and rails.
    sketch.ground(rect(-laneHalfWidth, laneHalfWidth, 0, blockDepth), 0x0b0906, 1);
    const tracks = [-60, -36, -12, 12, 36, 60];
    const ties: [Ground, Ground][] = [];
    const rails: [Ground, Ground][] = [];
    for (const x of tracks) {
      for (let v = 4; v < blockDepth; v += 12) ties.push([at(x - 6, v), at(x + 6, v)]);
      for (const offset of [-3.5, 3.5]) rails.push([at(x + offset, 0), at(x + offset, blockDepth)]);
    }
    sketch.segments(ties, 0, 0x3a2f20, 0.9, 1.6);
    sketch.segments(rails, 0, accent, 0.35);
    if (block.id % 6 === 1) sketch.segments([[at(-36, 10), at(-12, 86)]], 0, accent, 0.35);
    // Freight wagons on the outer sidings, sawtooth sheds at the edges.
    const wagonTones = [0x4a3a22, 0x3a2a1c, 0x2c3a33];
    for (const side of sides) {
      for (const v of [4, 34, 64]) {
        if (random() < 0.3) continue;
        const tone = wagonTones[Math.floor(random() * wagonTones.length)];
        sketch.prism(rect(side * 96, side * 114, v, v + 27), 9, {
          wall: mixColor(tone, background, 0.55),
          roof: tone,
          edge: accent,
          edgeAlpha: 0.45,
        });
      }
      if ((block.id + (side > 0 ? 1 : 0)) % 6 === 2) {
        const center = at(side * 170, 48);
        sketch.ground(circle(center, 30), 0x120e09, 1, accent, 0.45);
        sketch.segments([[at(side * 144, 48), at(side * 196, 48)]], 0, accent, 0.4);
      } else {
        sketch.prism(rect(side * 130, side * 220, 8, 88), 22, districtTone(accent, 0.45));
        const teeth: [Ground, Ground][] = [];
        for (let v = 20; v < 84; v += 13) teeth.push([at(side * 134, v), at(side * 216, v - 5)]);
        sketch.segments(teeth, 22, accent, 0.35);
      }
    }
    // A signal gantry crosses overhead with a lamp over every track.
    if (block.id % 4 === 1) {
      sketch.overhead(rect(-96, 96, 46, 52), 40, 0x0b0a08, accent, 0.45);
      sketch.segments(
        tracks.map((x) => [at(x - 4, 49), at(x - 2, 49)]),
        40,
        0x58e08a,
        0.9,
        2,
      );
    }
  },

  valley(sketch, block, at) {
    // Stepped rock strata wall the gorge, darker toward it; higher terraces paint over lower ones. Each edge matches the next block's.
    for (const side of sides) {
      for (let layer = 0; layer <= 2; layer++) {
        const edge = (id: number) => laneHalfWidth + 10 + layer * 24 + 8 * Math.sin(id * 0.9 + layer * 2);
        const foot = [
          at(side * edge(block.id), 0),
          at(side * 320, 0),
          at(side * 320, blockDepth),
          at(side * edge(block.id - 1), blockDepth),
        ];
        sketch.prism(foot, 14 + layer * 16, {
          wall: mixColor(0x2a2350, background, 0.6 - layer * 0.12),
          roof: mixColor(0x2a2350, background, 0.5 - layer * 0.12),
          edge: block.accent,
          edgeAlpha: 0.42 - layer * 0.07,
        });
      }
    }
    // A dry riverbed down the gorge floor.
    const bend = (id: number) => 10 * Math.sin(id * 0.7);
    const bed = [
      at(bend(block.id) - 4, 0),
      at(bend(block.id) + 4, 0),
      at(bend(block.id - 1) + 4, blockDepth),
      at(bend(block.id - 1) - 4, blockDepth),
    ];
    sketch.ground(bed, 0x3a3466, 0.6);
    sketch.segments([[at(bend(block.id), 0), at(bend(block.id - 1), blockDepth)]], 0, block.accent, 0.18);
  },

  reactor(sketch, block, at, rect) {
    const random = blockRandom(block.id, 4);
    const { accent } = block;
    // Conduits frame the lane, with a lit junction on each.
    for (const side of sides) {
      sketch.ground(rect(side * 82, side * 90, 0, blockDepth), 0x0d2a33, 1);
      sketch.segments(
        [-3, 3].map((offset) => [at(side * 86 + offset, 0), at(side * 86 + offset, blockDepth)]),
        0,
        accent,
        0.4,
      );
      sketch.ground(circle(at(side * 86, 30), 4, 1, 6), accent, 0.35, 0x9ff0ff, 0.6);
    }
    const side = block.id & 1 ? -1 : 1;
    if (block.id % 3 === 0) {
      // A reactor dome: rings stepping up to a lit core.
      const center = at(side * 150, 48);
      sketch.prism(circle(center, 46), 4, { wall: 0x050f12, roof: 0x07161b, edge: accent, edgeAlpha: 0.45 });
      sketch.prism(circle(center, 33), 9, { wall: 0x07161b, roof: 0x0b2229, edge: accent, edgeAlpha: 0.3 });
      sketch.prism(circle(center, 18), 14, { wall: 0x0b2229, roof: 0x103640, edge: 0x7ce6f6, edgeAlpha: 0.55 });
      sketch.prism(circle(center, 7, 0.85, 8), 15, { wall: 0x103640, roof: 0x3f8f9c, edge: 0x7ce6f6, edgeAlpha: 0.6 });
    } else if (block.id % 3 === 1) {
      // A cooling tower: a wide rim around a dark throat.
      const radius = 24 + random() * 10;
      sketch.prism(
        circle(at(side * 150, 48), radius),
        40,
        { wall: 0x081217, roof: 0x030608, edge: accent, edgeAlpha: 0.45 },
        0.8,
      );
    } else {
      sketch.prism(rect(side * 120, side * 220, 12, 80), 20, districtTone(accent, 0.35));
    }
    sketch.prism(rect(-side * 140, -side * 230, 20, 76), 14 + random() * 18, districtTone(accent, 0.3));
    // One arc of current between two pylons: the only bright background element.
    if (block.id % 5 === 2) {
      const from = at(side * 110, 20);
      const to = at(side * 175, 76);
      for (const p of [from, to])
        sketch.prism(circle(p, 4, 1, 6), 30, { wall: 0x0d2a33, roof: 0x0d2a33, edge: 0x9ff0ff, edgeAlpha: 0.6 });
      const flicker = Math.sin(block.phase * 23) > -0.3 ? 1 : 0.25;
      const zig: Ground[] = Array.from({ length: 6 }, (_, k) => {
        const t = k / 5;
        const jitter = k % 5 ? 6 * Math.sin(block.phase * 17 + k * 2.3) : 0;
        return [from[0] + (to[0] - from[0]) * t + jitter, from[1] + (to[1] - from[1]) * t - jitter];
      });
      const arc = zig.slice(1).map((p, k): [Ground, Ground] => [zig[k], p]);
      sketch.segments(arc, 30, accent, 0.18 * flicker, 4);
      sketch.segments(arc, 30, 0x9ff0ff, 0.7 * flicker);
    }
  },

  crown(sketch, block, at, rect) {
    const random = blockRandom(block.id, 5);
    const { accent } = block;
    // A tiled plaza in the lane.
    const tiles: [Ground, Ground][] = [];
    for (let v = 0; v < blockDepth; v += 24) {
      for (let x = -72; x <= 48; x += 24) {
        const top = at(x + 12, v);
        const right = at(x + 24, v + 12);
        const bottom = at(x + 12, v + 24);
        const left = at(x, v + 12);
        tiles.push([top, right], [right, bottom], [bottom, left], [left, top]);
      }
    }
    sketch.segments(tiles, 0, accent, 0.1);
    for (const side of sides) {
      // Outer city beyond the walls.
      sketch.prism(rect(side * 140, side * 200, 12, 72), 18 + random() * 20, districtTone(accent, 0.3));
      // The fortress wall with its battlements.
      sketch.prism(rect(side * 88, side * 116, 0, blockDepth), 26, {
        wall: 0x0c1424,
        roof: 0x16223a,
        edge: accent,
        edgeAlpha: 0.5,
      });
      const merlons: [Ground, Ground][] = [];
      for (let v = 4; v < blockDepth; v += 14) merlons.push([at(side * 92, v), at(side * 112, v)]);
      sketch.segments(merlons, 26, accent, 0.3, 2);
      // Round bastion towers stand along the walls, flying a pale banner.
      if ((block.id + (side > 0 ? 1 : 0)) % 2 === 0) {
        const center = at(side * 108, 48);
        sketch.prism(circle(center, 20, 1, 12), 44, { wall: 0x0c1424, roof: 0x1a2944, edge: accent, edgeAlpha: 0.55 });
        const ring = circle(center, 9, 1, 8);
        sketch.segments(
          ring.map((point, k): [Ground, Ground] => [point, ring[(k + 1) % ring.length]]),
          44,
          accent,
          0.4,
        );
        sketch.segments([[at(side * 128, 44), at(side * 138, 48)]], 44, 0xe8eefa, 0.5, 2);
      }
    }
    // The gate crosses overhead: a dark arch with lit trim and a crest.
    if (block.id % 8 === 4) {
      sketch.overhead(rect(-116, 116, 40, 54), 60, 0x080d18, accent, 0.6);
      sketch.segments(
        [
          [at(-52, 54), at(-26, 46)],
          [at(-26, 46), at(26, 46)],
          [at(26, 46), at(52, 54)],
        ],
        60,
        accent,
        0.5,
      );
    }
  },
};
