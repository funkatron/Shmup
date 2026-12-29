// District scenery in the filled style of the newer airframes: dark solid volumes with a dim lit
// roof edge, one signature place per district, and a clear lane down the middle. Each 96-unit
// block is described here as plain shapes; `City` projects and paints them.

/** "traced" is the original glowing outline city; "volumes" is the filled district scenery. */
export type CityStyle = "traced" | "volumes";

/** The filled district scenery is the default (Edward, 2026-12-14); `?backgrounds=old` brings back the traced city. */
export const cityStyle = (backgrounds: string | null): CityStyle => (backgrounds === "old" ? "traced" : "volumes");

export const blockDepth = 96;
/** How fast the street scrolls toward the viewer, in world units a second. */
export const cityScrollSpeed = 62;
/** The deep layer lies this far below the street and scrolls at this share of the city's speed. */
export const depthBelow = 180;
export const depthSpeed = 0.4;
/** Haze drifts this far above the street, so perspective alone sweeps it past faster than the city. */
export const hazeAbove = 170;
/** Haze rides a wind toward the viewer, a little faster than the ground. */
export const hazeSpeed = 1.3;
/** Haze keeps at least this far from the avenue, so it only brushes the lane's edges. */
export const hazeClearance = 50;
/** Tall edge pieces stand at least this far from the avenue, clear of the lane even as they lean outward. */
export const towerClearance = 124;
/** Half-width of the flight lane, in world units either side of the avenue. Only ground detail and overhead pieces sit inside it. */
export const laneHalfWidth = 85;

/** Overhead bridges run this far to each side of the avenue: past both screen edges however far it sways or the fighter banks. */
export const bridgeReach = 340;
/**
 * How high the Neon Port's cranes, the Switchyard's bridge and Crown Gate's gate stand, in world units. So far above the
 * street, perspective alone sweeps them past at about 1.9 times the ground's speed (Edward, 2026-12-26).
 */
export const highOverhead = 190;
/**
 * The Switchyard's railway bridge, in world units. Its shadow falls well clear of it. Girders and
 * sleepers are solid with open gaps between them, so the fighter still shows from below.
 */
const yardBridge = {
  /** Its far and near edges within the block. */
  far: 32,
  near: 64,
  height: highOverhead,
  girder: 6,
  /** The sleepers hang this far under the girders' tops, which gives the bridge thickness. */
  drop: 10,
  sleeper: { width: 7, pitch: 14 },
  shadow: 0.5,
};

/**
 * Crown Gate's overhead gate, in world units: its walls' outer edges in the block and how deep each wall is,
 * the ribs that hang under them, their battlements, and the crest's half width and reach from the middle.
 */
const crownGate = {
  far: 30,
  near: 66,
  wall: 8,
  drop: 10,
  rib: { width: 5, pitch: 28 },
  merlon: { width: 9, depth: 5, pitch: 18 },
  crest: { halfWidth: 15, reach: 17 },
  shadow: 0.5,
};

/** The Neon Port's gantry crane, in world units: its boom's edges in the block, and how far its container hangs below it. */
const portCrane = { far: 38, near: 56, girder: 4, brace: 15, hang: 34, shadow: 0.35 };

/**
 * Where the city's camera shows a world point on the playfield, with the fighter at `shipX`: `x` across the
 * street, `y` growing toward the viewer, and `height` above the ground. Higher and nearer things look larger.
 */
export function streetView(x: number, y: number, height: number, shipX: number): [x: number, y: number] {
  const scale = 345 / (430 - height - y * 0.3);
  return [180 + (x - (shipX - 180) * 0.12) * scale, 210 + (y - height * 0.32) * scale];
}

/** Seconds for overhead scenery to fade out as the boss arrives. */
export const overheadFadeSeconds = 0.8;

/**
 * How far overhead scenery (arches, trusses, gantries) has faded, from 0 shown to 1 gone, after
 * `seconds` more: it fades out while the boss is on screen, so nothing passes over the boss, and
 * fades back in at the same rate when it is not. Defeating the boss ends the flight and freezes the
 * scene for the debrief, so in play the scenery stays hidden until the next flight resets it.
 */
export function overheadFade(current: number, bossOnScreen: boolean, seconds: number) {
  const step = seconds / overheadFadeSeconds;
  return bossOnScreen ? Math.min(1, current + step) : Math.max(0, current - step);
}

/** How far the street sways from side to side, in world units, and how quickly from block to block. */
const avenueSway = { reach: 28, perBlock: 0.42 };
const avenueEdge = (id: number) => avenueSway.reach * Math.sin(id * avenueSway.perBlock);

/** The middle of the street, in world units across it, at the far (`id`) and near edges of a block. */
export const avenueEdges = (id: number): [far: number, near: number] => [avenueEdge(id), avenueEdge(id - 1)];

/**
 * The middle of the street where the block of route time `blockTime` stands: `y` world units down the street
 * at `elapsed` route seconds is the ground of route time `elapsed - y / cityScrollSpeed`.
 */
export function avenueAt(blockTime: number) {
  const place = (blockTime * cityScrollSpeed) / blockDepth;
  const id = Math.floor(place);
  return avenueEdge(id) + (avenueEdge(id + 1) - avenueEdge(id)) * (place - id);
}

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
  /** A tall piece at the screen edge, painted over the city so it sweeps past faster, with an optional lamp on top. */
  tower(foot: Ground[], height: number, tone: Tone, topScale?: number, lamp?: number): void;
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
  /** Leaves out what crosses overhead, so a Warden's launch from its hangar is not hidden. */
  openSky?: boolean;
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

/** Draws one block of a district at street level, with its tall edge pieces. */
export function drawBlock(sketch: ScenerySketch, block: Block) {
  paint(painters, sketch, block);
}

/** Draws one block of a district's deep layer, seen through the lane far below the street. */
export function drawDepths(sketch: ScenerySketch, block: Block) {
  paint(depthPainters, sketch, block);
}

/** Draws one block of a district's haze, drifting high over the street. */
export function drawHaze(sketch: ScenerySketch, block: Block) {
  paint(hazePainters, sketch, block);
}

function paint(set: Record<DistrictKey, Painter>, sketch: ScenerySketch, block: Block) {
  const { at, rect } = frame(block);
  set[block.district](sketch, block, at, rect);
}

/** Positions within a block. They follow the avenue as it sways, so the lane stays centred on it. */
function frame(block: Block) {
  const at = (dx: number, v: number): Ground => [block.avenue + ((block.next - block.avenue) * v) / blockDepth + dx, v];
  const rect = (x0: number, x1: number, v0: number, v1: number): Ground[] => [
    at(x0, v0),
    at(x1, v0),
    at(x1, v1),
    at(x0, v1),
  ];
  return { at, rect };
}

type At = (dx: number, v: number) => Ground;
type Rect = (x0: number, x1: number, v0: number, v1: number) => Ground[];
type Painter = (sketch: ScenerySketch, block: Block, at: At, rect: Rect) => void;

const sides = [-1, 1] as const;

const painters: Record<DistrictKey, Painter> = {
  port(sketch, block, at, rect) {
    const random = blockRandom(block.id, 1);
    const { accent } = block;
    // The channel is the lane: dark water over the harbour floor, with a few ripples and lit quay edges.
    sketch.ground(rect(-80, 80, 0, blockDepth), 0x061722, 0.7);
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
    // A tall gantry crane reaches over the water from one quay: a tower, and a boom of two braced girders.
    if (block.id % 5 === 0) {
      const { far, near, girder, brace, hang, shadow } = portCrane;
      const side = block.id & 2 ? -1 : 1;
      const root = side * 110;
      const tip = side * -40;
      const steel = mixColor(accent, background, 0.78);
      sketch.ground(rect(root, tip, far, near), 0x000000, shadow);
      sketch.prism(rect(side * 96, root, 40, 54), highOverhead, districtTone(accent, 0.5));
      // Its trolley runs a container out over the water and back, slung under the boom.
      const reach = 0.5 + 0.5 * Math.sin(block.phase * 0.8 + block.id);
      const trolley = side * (100 - 128 * reach);
      sketch.overhead(rect(trolley - 9, trolley + 9, far + 2, near - 2), highOverhead - hang, 0x2a1730, accent, 0.6);
      for (let x = 0; x < Math.abs(root - tip); x += brace) {
        const from = root - side * x;
        sketch.overhead(rect(from, from - side * 3, far, near), highOverhead, steel, accent, 0.4);
      }
      for (const v of [far, near - girder])
        sketch.overhead(rect(root, tip, v, v + girder), highOverhead, steel, accent, 0.9);
    }
    // A dockside silo on the outer quays, near enough to sweep past faster than the docks.
    if (block.id % 3 === 0) {
      const side = block.id & 4 ? -1 : 1;
      const tone = { wall: 0x0a0d18, roof: mixColor(accent, background, 0.7), edge: accent, edgeAlpha: 0.5 };
      sketch.tower(rect(side * 140, side * 172, 30, 62), 65, tone, 1, 0xffe2b0);
    }
  },

  yard(sketch, block, at, rect) {
    const random = blockRandom(block.id, 2);
    const { accent } = block;
    // Six tracks cross the lane on a viaduct: a deck under each, the lower streets between them.
    const tracks = [-60, -36, -12, 12, 36, 60];
    for (const x of tracks) sketch.ground(rect(x - 8, x + 8, 0, blockDepth), 0x0b0906, 1);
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
    // A railway bridge crosses high overhead from edge to edge (Edward, 2026-12-25).
    if (block.id % 4 === 1 && !block.openSky) {
      const { far, near, height, girder, drop, sleeper, shadow } = yardBridge;
      const across = (v0: number, v1: number) => rect(-bridgeReach, bridgeReach, v0, v1);
      const steel = mixColor(accent, background, 0.78);
      sketch.ground(across(far, near), 0x000000, shadow);
      for (let x = -bridgeReach; x < bridgeReach; x += sleeper.pitch)
        sketch.overhead(rect(x, x + sleeper.width, far, near), height - drop, 0x15110a, accent, 0.3);
      // The rails, then the girders along both edges.
      for (const v of [far + 11, near - 11])
        sketch.overhead(across(v - 0.8, v + 0.8), height - drop, steel, accent, 0.7);
      for (const v of [far, near - girder]) sketch.overhead(across(v, v + girder), height, steel, accent, 0.95);
      // A signal lamp over every track.
      for (const [k, x] of tracks.entries()) {
        const clear = Math.sin(block.phase * 1.7 + k * 1.3 + block.id) > -0.2;
        const lamp = clear ? 0x58e08a : 0xe0a23a;
        sketch.overhead(rect(x - 2, x + 2, near - 4, near - 2), height, lamp, lamp, 0.9);
      }
    }
    // Water towers along the sidings, lit on top.
    if (block.id % 2 === 0) {
      const side = block.id & 2 ? -1 : 1;
      const tone = { wall: 0x0b0a08, roof: mixColor(accent, background, 0.7), edge: accent, edgeAlpha: 0.5 };
      sketch.tower(circle(at(side * 156, 48), 15, 1, 12), 60, tone, 1, 0xffe2b0);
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
    // Rock spires stand above the terraces and sweep past faster than the gorge.
    if (block.id % 2 === 0) {
      const random = blockRandom(block.id, 3);
      const side = block.id & 2 ? -1 : 1;
      const spire = circle(at(side * (150 + random() * 20), 48), 14 + random() * 6, 0.8, 5);
      const tone = { wall: 0x1a1530, roof: 0x2a2350, edge: block.accent, edgeAlpha: 0.45 };
      sketch.tower(spire, 55 + random() * 25, tone, 0.45);
    }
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
    // Exhaust stacks at the edges, each with a vent glow on top.
    if (block.id % 3 === 2) {
      const stackSide = block.id & 4 ? -1 : 1;
      const tone = { wall: 0x081217, roof: mixColor(accent, background, 0.7), edge: accent, edgeAlpha: 0.5 };
      sketch.tower(circle(at(stackSide * 160, 50), 16, 1, 12), 70, tone, 0.85, 0x9ff0ff);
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
        const flap = 3 * Math.sin(block.phase * 6 + block.id);
        sketch.segments([[at(side * 128, 44), at(side * 138, 48 + flap)]], 44, 0xe8eefa, 0.5, 2);
        // A searchlight on the bastion sweeps the plaza.
        const sweep = 0.8 * Math.sin(block.phase * 0.6 + block.id * 1.3);
        const beam = (angle: number) => at(side * 108 - side * 150 * Math.cos(angle), 48 + 150 * Math.sin(angle));
        sketch.ground([center, beam(sweep - 0.12), beam(sweep + 0.12)], 0xcfe0ff, 0.07);
      }
    }
    // The gate crosses high overhead from edge to edge: two battlemented walls joined by ribs, with a crest.
    if (block.id % 8 === 4 && !block.openSky) {
      const { far, near, wall, drop, rib, merlon, crest, shadow } = crownGate;
      const across = (v0: number, v1: number) => rect(-bridgeReach, bridgeReach, v0, v1);
      const stone = 0x16223a;
      sketch.ground(across(far, near), 0x000000, shadow);
      for (let x = -bridgeReach; x < bridgeReach; x += rib.pitch)
        sketch.overhead(rect(x, x + rib.width, far, near), highOverhead - drop, 0x0c1424, accent, 0.4);
      for (let x = -bridgeReach; x < bridgeReach; x += merlon.pitch)
        for (const v of [far - merlon.depth, near])
          sketch.overhead(rect(x, x + merlon.width, v, v + merlon.depth), highOverhead, stone, accent, 0.7);
      for (const v of [far, near - wall]) sketch.overhead(across(v, v + wall), highOverhead, stone, accent, 0.95);
      const middle = (far + near) / 2;
      const shield = (half: number, reach: number) => [
        at(-half, middle - reach),
        at(half, middle - reach),
        at(half, middle),
        at(0, middle + reach),
        at(-half, middle),
      ];
      sketch.overhead(shield(crest.halfWidth, crest.reach), highOverhead, 0x1a2944, 0xe8eefa, 0.85);
      sketch.overhead(shield(crest.halfWidth * 0.5, crest.reach * 0.5), highOverhead, stone, accent, 0.9);
    }
    // Spired towers on the outer city rise past the walls.
    if (block.id % 2 === 1) {
      const side = block.id & 2 ? -1 : 1;
      const tone = { wall: 0x0c1424, roof: mixColor(accent, background, 0.7), edge: accent, edgeAlpha: 0.55 };
      sketch.tower(rect(side * 140, side * 168, 30, 58), 70, tone, 0.55, 0xe8eefa);
    }
  },
};

const harbourFloor = 0x03101a;

const depthPainters: Record<DistrictKey, Painter> = {
  port(sketch, block, at, rect) {
    // The harbour floor: rocks and the odd sunken hull, dim through the water.
    const random = blockRandom(block.id, 11);
    sketch.ground(rect(-320, 320, 0, blockDepth), harbourFloor, 1);
    for (let k = 0; k < 3; k++) {
      const rock = circle(at(-150 + random() * 300, 10 + random() * 76), 6 + random() * 8, 0.8, 6);
      sketch.prism(rock, 4 + random() * 6, { wall: 0x041820, roof: 0x08242e, edge: 0x3d8aa6, edgeAlpha: 0.25 });
    }
    if (block.id % 5 === 1) {
      const x = (block.id & 2 ? -1 : 1) * 40;
      const wreck = [at(x - 10, 14), at(x + 10, 14), at(x + 12, 60), at(x, 84), at(x - 12, 60)];
      sketch.segments(
        wreck.map((point, k): [Ground, Ground] => [point, wreck[(k + 1) % wreck.length]]),
        0,
        0x3d8aa6,
        0.25,
      );
    }
  },

  yard(sketch, block, at, rect) {
    // The lower streets under the viaduct, with lit windows.
    const random = blockRandom(block.id, 12);
    const { accent } = block;
    sketch.ground(rect(-320, 320, 0, blockDepth), 0x070605, 1);
    sketch.segments(
      [-100, 0, 100].map((x): [Ground, Ground] => [at(x, 0), at(x, blockDepth)]),
      0,
      accent,
      0.2,
      2,
    );
    for (const [x0, x1] of [
      [-180, -110],
      [-90, -10],
      [10, 90],
      [110, 180],
    ]) {
      const height = 10 + random() * 12;
      sketch.prism(rect(x0, x1, 10, 82), height, districtTone(mixColor(accent, background, 0.5), 0.18));
      const windows: [Ground, Ground][] = [];
      for (let k = 0; k < 3; k++) {
        const x = x0 + 8 + random() * (x1 - x0 - 16);
        const v = 16 + random() * 60;
        windows.push([at(x, v), at(x + 4, v)]);
      }
      sketch.segments(windows, height, 0xf0c070, 0.35, 2);
    }
  },

  valley(sketch, block, at, rect) {
    // The gorge floor far below the terraces: a river winding between boulders.
    const random = blockRandom(block.id, 13);
    sketch.ground(rect(-320, 320, 0, blockDepth), 0x0a0816, 1);
    const bend = riverBend;
    const river = [
      at(bend(block.id) - 14, 0),
      at(bend(block.id) + 14, 0),
      at(bend(block.id - 1) + 14, blockDepth),
      at(bend(block.id - 1) - 14, blockDepth),
    ];
    sketch.ground(river, 0x1b2550, 0.9);
    sketch.segments([[at(bend(block.id), 0), at(bend(block.id - 1), blockDepth)]], 0, 0x7f8fe8, 0.3);
    for (let k = 0; k < 4; k++) {
      const boulder = circle(at(-200 + random() * 400, 8 + random() * 80), 5 + random() * 7, 0.8, 6);
      sketch.prism(boulder, 3 + random() * 6, { wall: 0x120e24, roof: 0x221c40, edge: block.accent, edgeAlpha: 0.25 });
    }
  },

  reactor(sketch, block, at, rect) {
    // A coolant trench under the lane: pipes, grates and glowing nodes.
    const { accent } = block;
    sketch.ground(rect(-320, 320, 0, blockDepth), 0x02090b, 1);
    for (const x of [-54, -18, 18, 54]) {
      sketch.ground(rect(x - 4, x + 4, 0, blockDepth), 0x0d2a33, 1);
      sketch.segments([[at(x, 0), at(x, blockDepth)]], 0, accent, 0.3);
    }
    sketch.segments(
      [12, 36, 60, 84].map((v): [Ground, Ground] => [at(-80, v), at(80, v)]),
      0,
      0x0f3a46,
      0.6,
      2,
    );
    const node = at(((block.id * 37) % 4) * 36 - 54, 48);
    sketch.ground(circle(node, 5, 1, 8), 0x7ce6f6, 0.35);
  },

  crown(sketch, block, at, rect) {
    // The lower town below the plaza: rooftops and lamps.
    const random = blockRandom(block.id, 15);
    const { accent } = block;
    sketch.ground(rect(-320, 320, 0, blockDepth), 0x05080f, 1);
    for (const [x0, x1] of [
      [-200, -120],
      [-100, -20],
      [20, 100],
      [120, 200],
    ]) {
      // One roof per lot keeps the far layer cheap to draw.
      const height = 8 + random() * 12;
      sketch.prism(rect(x0, x1, 8, 86), height, districtTone(mixColor(accent, background, 0.6), 0.12));
      if (random() < 0.6) {
        const lamp = at(x0 + random() * (x1 - x0), 12 + random() * 70);
        sketch.segments([[lamp, [lamp[0] + 3, lamp[1]]]], height, 0xffe2b0, 0.4, 2);
      }
    }
  },
};

// Dark, translucent and sparse, so it adds depth without hiding a shot.
const hazeTones: Record<DistrictKey, number> = {
  port: 0x0b2030,
  yard: 0x1a140c,
  valley: 0x2a2350,
  reactor: 0x103640,
  crown: 0x16223a,
};

const hazePainter: Painter = (sketch, block, at) => {
  const random = blockRandom(block.id, 21);
  const side = random() < 0.5 ? -1 : 1;
  const radius = 22 + random() * 12;
  const centerX = side * (hazeClearance + 40 + random() * 30);
  const centerV = random() * blockDepth;
  const puff = Array.from({ length: 9 }, (_, k): Ground => {
    const angle = (k * Math.PI * 2) / 9;
    const reach = radius * (0.75 + 0.25 * Math.sin(k * 2.1 + block.id));
    return at(centerX + reach * Math.cos(angle), centerV + reach * 0.6 * Math.sin(angle));
  });
  sketch.ground(puff, hazeTones[block.district], 0.55, block.accent, 0.2);
};

const hazePainters: Record<DistrictKey, Painter> = {
  port: hazePainter,
  yard: hazePainter,
  valley: hazePainter,
  reactor: hazePainter,
  crown: hazePainter,
};

/** The gorge river's centre at a block's far edge; the block below starts where this one ends. */
const riverBend = (id: number) => 30 * Math.sin(id * 0.7);

export type Layer = "street" | "deep";

/**
 * Something that travels through a district on its own: a wagon, a boat, a car, a pulse of light.
 * Each instance is short and drawn in the frame of the block it is passing, so it follows the avenue.
 */
export type Mover = {
  district: DistrictKey;
  layer: Layer;
  /** World units a second relative to the ground: positive heads toward the viewer, negative away. */
  speed: number;
  /** World distance from one instance to the next. */
  period: number;
  /** Draws instance `index` at depth `v` into `block`. */
  draw: (sketch: ScenerySketch, block: Block, v: number, index: number) => void;
};

/**
 * Where a mover's instances fall in world y between `from` and `to`. Instance k rides the ground,
 * `groundDistance` having scrolled past, and has travelled `travel` on top of it.
 */
export function moverPositions(groundDistance: number, travel: number, period: number, from: number, to: number) {
  const offset = groundDistance + travel;
  const positions: { y: number; index: number }[] = [];
  for (let k = Math.floor((offset - to) / period) + 1; k <= Math.floor((offset - from) / period); k++) {
    positions.push({ y: offset - k * period, index: k });
  }
  return positions.filter(({ y }) => y >= from && y < to);
}

const chance = (index: number, salt: number) => blockRandom(index, salt)();
const wagonTones = [0x4a3a22, 0x3a2a1c, 0x2c3a33, 0x3a2430];

/** A freight train on one track, built wagon by wagon. Trains of 5 to 9 cars run with gaps between them. */
function freight(track: number, speed: number, salt: number): Mover {
  const cycle = 16;
  return {
    district: "yard",
    layer: "street",
    speed,
    period: 25,
    draw(sketch, block, v, index) {
      const train = Math.floor(index / cycle);
      const car = index - train * cycle;
      const length = 5 + Math.floor(chance(train, salt) * 5);
      if (car >= length) return;
      const { at, rect } = frame(block);
      // The front car leads in the direction of travel: the nearest when heading toward the viewer.
      const locomotive = car === (speed > 0 ? 0 : length - 1);
      const tone = locomotive ? 0x2c3a33 : wagonTones[Math.floor(chance(index, salt + 1) * wagonTones.length)];
      sketch.prism(rect(track - 6, track + 6, v - 11, v + 11), 4, {
        wall: mixColor(tone, background, 0.55),
        roof: tone,
        edge: block.accent,
        edgeAlpha: locomotive ? 0.6 : 0.4,
      });
      if (locomotive) {
        const nose = v + Math.sign(speed) * 11;
        sketch.segments([[at(track - 3, nose), at(track + 3, nose)]], 4, 0xffe2b0, 0.9, 2);
      }
    },
  };
}

/** Boats in the harbour channel, trailing a wake. Some slots stay empty. */
function boat(x: number, speed: number, period: number, salt: number): Mover {
  return {
    district: "port",
    layer: "street",
    speed,
    period,
    draw(sketch, block, v, index) {
      if (chance(index, salt) < 0.3) return;
      const { at } = frame(block);
      const ferry = chance(index, salt + 1) < 0.4;
      const half = ferry ? 17 : 10;
      const beam = ferry ? 9 : 6;
      const ahead = Math.sign(speed);
      const bow = v + ahead * half;
      const stern = v - ahead * half;
      sketch.prism(
        [
          at(x - beam, stern),
          at(x + beam, stern),
          at(x + beam, v + ahead * half * 0.4),
          at(x, bow),
          at(x - beam, v + ahead * half * 0.4),
        ],
        3,
        { wall: 0x0c1220, roof: ferry ? 0x1d2a40 : 0x24202e, edge: 0x8ab0c8, edgeAlpha: 0.55 },
      );
      sketch.segments(
        [
          [at(x - beam * 0.6, stern), at(x - beam - 8, stern - ahead * 30)],
          [at(x + beam * 0.6, stern), at(x + beam + 8, stern - ahead * 30)],
        ],
        0,
        0x9fd8e8,
        0.3,
      );
      sketch.segments([[at(x - 1, bow - ahead * 2), at(x + 1, bow - ahead * 2)]], 4, 0xffe2b0, 0.85, 2);
    },
  };
}

/** Cars on a lower street: headlights in front, tail lights behind. */
function traffic(district: DistrictKey, x: number, speed: number, salt: number): Mover {
  return {
    district,
    layer: "deep",
    speed,
    period: 46,
    draw(sketch, block, v, index) {
      if (chance(index, salt) < 0.35) return;
      const { at } = frame(block);
      const ahead = Math.sign(speed);
      sketch.segments(
        [
          [at(x - 3, v + ahead * 4), at(x - 1.5, v + ahead * 4)],
          [at(x + 1.5, v + ahead * 4), at(x + 3, v + ahead * 4)],
        ],
        0,
        0xffe2b0,
        0.4,
        2,
      );
      sketch.segments([[at(x - 3, v - ahead * 4), at(x + 3, v - ahead * 4)]], 0, 0xff6040, 0.35, 2);
    },
  };
}

/** A short streak of light running along a line: coolant, current, power. */
function pulse(
  district: DistrictKey,
  layer: Layer,
  xs: number[],
  speed: number,
  period: number,
  color: number,
  alpha: number,
): Mover {
  return {
    district,
    layer,
    speed,
    period,
    draw(sketch, block, v, index) {
      const { at } = frame(block);
      const x = xs[((index % xs.length) + xs.length) % xs.length];
      sketch.segments([[at(x, v), at(x, v + 8)]], 0, color, alpha, 2);
    },
  };
}

export const movers: Mover[] = [
  // Neon Port: tugs and ferries both ways down the channel.
  boat(-40, 45, 230, 31),
  boat(42, -28, 310, 32),
  // Switchyard: freight both ways, and traffic on the streets below the viaduct.
  freight(-36, 55, 33),
  freight(12, -40, 34),
  freight(60, 30, 35),
  traffic("yard", -100, 34, 36),
  traffic("yard", 0, -26, 37),
  traffic("yard", 100, 30, 38),
  // Lower Valley: the river's current far below.
  {
    district: "valley",
    layer: "deep",
    speed: 40,
    period: 22,
    draw(sketch, block, v, index) {
      const { at } = frame(block);
      const center = riverBend(block.id) + ((riverBend(block.id - 1) - riverBend(block.id)) * v) / blockDepth;
      const lane = ((((index % 3) + 3) % 3) - 1) * 7;
      sketch.segments([[at(center + lane, v), at(center + lane, v + 9)]], 0, 0x9fb0ff, 0.35, 1.5);
    },
  },
  // Arc Reactor: power racing along the conduits, coolant through the trench.
  pulse("reactor", "street", [-86, 86], 140, 64, 0x9ff0ff, 0.6),
  pulse("reactor", "deep", [-54, -18, 18, 54], 70, 48, 0x7ce6f6, 0.4),
  // Crown Gate: sentries with lanterns walk the walls, and traffic in the lower town.
  {
    district: "crown",
    layer: "street",
    speed: 16,
    period: 70,
    draw(sketch, block, v) {
      const { at } = frame(block);
      sketch.segments([[at(-103, v), at(-101, v)]], 27, 0xffe2b0, 0.8, 3);
    },
  },
  {
    district: "crown",
    layer: "street",
    speed: -16,
    period: 82,
    draw(sketch, block, v) {
      const { at } = frame(block);
      sketch.segments([[at(101, v), at(103, v)]], 27, 0xffe2b0, 0.8, 3);
    },
  },
  traffic("crown", -110, 28, 39),
  traffic("crown", 110, -24, 40),
];
