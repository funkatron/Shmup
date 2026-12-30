// Filled hulls for the scout, raider, carrier, frigate and Warden, in the same style as the
// newer airframes in enemy-art.ts: a dark hull with a lit edge, lighter panels, dark intakes,
// a bright canopy and engine flames. Each hull is painted once into a texture, so it costs no
// more per frame than the traced outlines it replaces. Designs were approved by Edward on the
// enemy redesign art board (2026-12-13).

import { hitLift, lift } from "./hit-flash";

type Point = [number, number];
type Fill = "base" | "panel" | "accent" | "edge" | "dark" | "core";
type Shape =
  | { kind: "poly"; points: Point[]; fill: Fill; opacity: number; outline: Fill }
  | { kind: "line"; from: Point; to: Point; color: Fill | "white"; width: number; opacity: number }
  | { kind: "dot"; at: Point; radius: number; color: Fill }
  | { kind: "flame"; x: number; top: number; length: number; halfWidth: number };

export type HullKind = "scout" | "raider" | "carrier" | "frigate" | "warden" | "superWarden";
export type Palette = { edge: number; base: number; panel: number; core?: number; accent?: number };
export type HullDesign = {
  palette: Palette;
  /** How far a hit lights its colours toward white, where that is not the usual. */
  hitLift?: number;
  /** Degrees to turn the nose-down drawing so the nose leads along the enemy's heading. */
  rotate: 0 | 90 | -90;
  shapes: Shape[];
};

/** Share of a hull's width and height that counts as a hit, so wingtips and fins can be grazed. */
export const hitFit = 0.85;
const darkFill = 0x080e17;
const edgeWidth = 1.4;
const flameHalfWidth = 4.5;

/** The texture key of each Warden damage stage, from undamaged to critical. */
export const wardenStages = ["warden", "warden-cracked", "warden-breached", "warden-critical"] as const;
/** The texture key of each Super Warden damage stage. */
export const superWardenStages = [
  "super-warden",
  "super-warden-cracked",
  "super-warden-breached",
  "super-warden-critical",
] as const;
/** Its red edge runs hotter as it breaks up. */
const superWardenEdges = [0xff4a3d, 0xff5c38, 0xff7434, 0xff9030];
const wardenEdges = [0xc79bff, 0xd29aff, 0xf08dc7, 0xff887a];

class Sketch {
  shapes: Shape[] = [];
  poly(points: Point[], fill: Fill = "base", opacity = 0.85, outline: Fill = "edge") {
    this.shapes.push({ kind: "poly", points, fill, opacity, outline });
  }
  line(from: Point, to: Point, color: Fill | "white" = "edge", width = 1.5, opacity = 1) {
    this.shapes.push({ kind: "line", from, to, color, width, opacity });
  }
  dot(at: Point, radius: number, color: Fill = "edge") {
    this.shapes.push({ kind: "dot", at, radius, color });
  }
  flame(x: number, top: number, length: number, halfWidth = flameHalfWidth) {
    this.shapes.push({ kind: "flame", x, top, length, halfWidth });
  }
  /** Draws a part on both sides of the centre line. */
  mirrored(draw: (side: number, mirror: (points: Point[]) => Point[]) => void) {
    for (const side of [-1, 1]) draw(side, (points) => points.map(([a, b]) => [a * side, b] as Point));
  }
}

/** The scout's texture keys, one for each way a flight moves, so the pilot can tell them apart at a glance. */
export const scoutSkins = ["scout", "scout-diver", "scout-ring"] as const;
export type ScoutSkin = (typeof scoutSkins)[number];
/** Orange for a flight that crosses, loops or dips; yellow for one that takes station and dives; pink for a ring. */
const scoutPalettes: Palette[] = [
  { edge: 0xff9961, base: 0x3a2418, panel: 0x6b3f26, accent: 0xffd98a, core: 0x8fe6ee },
  { edge: 0xffd84a, base: 0x33290c, panel: 0x7a2a1c, accent: 0xff6a4a, core: 0xf2f7ff },
  { edge: 0xff7ad9, base: 0x35142f, panel: 0x5c2a66, accent: 0xa9f0ff, core: 0xfff0a8 },
];

/**
 * The scout: a small swept-wing fighter. Edward, 2026-12-29: "Maybe we should make the scouts more detailed
 * too." It is drawn 24 pixels wide, so the detail is in a few strong marks: a glazed canopy, a stripe and a
 * lamp on each wing, twin fins and intakes.
 */
function scout(skin = 0): HullDesign {
  const s = new Sketch();
  s.mirrored((side, m) => {
    // The wing, its inner panel and its leading-edge stripe.
    s.poly(
      m([
        [6, 10],
        [44, -20],
        [42, -28],
        [30, -30],
        [6, -18],
      ]),
    );
    s.poly(
      m([
        [10, -2],
        [31, -20],
        [27, -26],
        [10, -15],
      ]),
      "panel",
    );
    s.line([side * 13, 3], [side * 39, -18], "accent", 2.4);
    s.dot([side * 42, -24], 2.8, "accent");
    // The tailplane and the fin above it.
    s.poly(
      m([
        [5, -22],
        [20, -34],
        [18, -40],
        [5, -34],
      ]),
      "panel",
    );
    s.line([side * 6, -24], [side * 6, -38], "edge", 2.2);
    // The intake beside the nose.
    s.poly(
      m([
        [4, 12],
        [10, 6],
        [10, -6],
        [4, -4],
      ]),
      "dark",
    );
  });
  // The body, from the nose back to the engine.
  s.poly([
    [0, 46],
    [-6, 26],
    [-8, 6],
    [-7, -30],
    [7, -30],
    [8, 6],
    [6, 26],
  ]);
  // The canopy, glazed, with one frame across it.
  s.poly(
    [
      [0, 36],
      [-4.5, 22],
      [-4.5, 10],
      [4.5, 10],
      [4.5, 22],
    ],
    "core",
    0.9,
  );
  s.line([-4.5, 20], [4.5, 20], "dark", 1.6);
  s.line([0, 6], [0, -24], "accent", 1.6, 0.8);
  s.flame(0, -30, 14);
  return { palette: scoutPalettes[skin], rotate: -90, shapes: s.shapes };
}

function raider(): HullDesign {
  const s = new Sketch();
  s.mirrored((side, m) => {
    s.poly(
      m([
        [10, 6],
        [50, 22],
        [46, -6],
        [30, -14],
        [12, -16],
      ]),
    );
    s.poly(
      m([
        [18, 0],
        [40, 10],
        [38, -4],
        [22, -9],
      ]),
      "panel",
    );
    s.line([side * 48, 20], [side * 48, 32], "edge", 3);
    s.poly(
      m([
        [8, -20],
        [19, -22],
        [19, -38],
        [8, -36],
      ]),
      "panel",
    );
    s.poly(
      m([
        [10, 2],
        [17, -4],
        [16, -15],
        [11, -13],
      ]),
      "dark",
    );
    s.flame(side * 13.5, -37, 12);
  });
  s.poly([
    [0, 42],
    [-9, 18],
    [-11, -14],
    [-7, -36],
    [7, -36],
    [11, -14],
    [9, 18],
  ]);
  s.poly(
    [
      [0, 30],
      [-5, 16],
      [-5, 6],
      [5, 6],
      [5, 16],
    ],
    "edge",
    0.65,
  );
  s.line([-5, -22], [5, -22], "edge", 2);
  return { palette: { edge: 0xff4b78, base: 0x3c1a28, panel: 0x6d2a44 }, rotate: 0, shapes: s.shapes };
}

function carrier(): HullDesign {
  const s = new Sketch();
  s.mirrored((side, m) => {
    s.poly(
      m([
        [18, -16],
        [32, -22],
        [32, -46],
        [22, -46],
      ]),
      "panel",
    );
    s.flame(side * 27, -46, 11);
    s.poly(
      m([
        [16, 20],
        [26, 14],
        [26, -2],
        [20, 0],
      ]),
      "panel",
    );
  });
  s.poly([
    [0, 44],
    [-17, 30],
    [-22, -30],
    [-14, -44],
    [14, -44],
    [22, -30],
    [17, 30],
  ]);
  s.poly(
    [
      [-12, -26],
      [12, -26],
      [12, 14],
      [-12, 14],
    ],
    "panel",
  );
  s.line([-12, -12], [12, -12], "dark", 2);
  s.line([-12, 1], [12, 1], "dark", 2);
  s.poly(
    [
      [-5, -22],
      [5, -22],
      [5, -16],
      [-5, -16],
    ],
    "edge",
    0.65,
  );
  s.poly(
    [
      [0, 37],
      [-7, 26],
      [7, 26],
    ],
    "edge",
    0.65,
  );
  s.flame(-8, -44, 10);
  s.flame(8, -44, 10);
  return { palette: { edge: 0x92ff60, base: 0x1f3a1a, panel: 0x3d6b2c }, rotate: 90, shapes: s.shapes };
}

function frigate(): HullDesign {
  const s = new Sketch();
  s.mirrored((side, m) => {
    s.poly(
      m([
        [10, -14],
        [26, -20],
        [26, -4],
        [10, 2],
      ]),
      "panel",
    );
    s.poly(
      m([
        [22, -30],
        [38, -26],
        [40, 22],
        [32, 34],
        [24, 22],
      ]),
    );
    s.poly(
      m([
        [28, -18],
        [35, -16],
        [35, 14],
        [29, 10],
      ]),
      "panel",
    );
    s.line([side * 32, 34], [side * 32, 46], "edge", 4);
    s.dot([side * 32, 18], 2.5);
    s.flame(side * 30, -28, 11);
    s.poly(
      m([
        [9, -6],
        [15, -10],
        [14, -20],
        [10, -18],
      ]),
      "dark",
    );
    s.flame(side * 7.5, -36, 12);
  });
  s.poly([
    [0, 34],
    [-12, 18],
    [-14, -20],
    [-9, -36],
    [9, -36],
    [14, -20],
    [12, 18],
  ]);
  s.poly(
    [
      [0, 24],
      [-5, 12],
      [-5, 2],
      [5, 2],
      [5, 12],
    ],
    "edge",
    0.65,
  );
  s.line([-6, -24], [6, -24], "edge", 2);
  return { palette: { edge: 0xff7562, base: 0x3c201f, panel: 0x6d3530 }, rotate: 0, shapes: s.shapes };
}

/** The Warden at a damage stage: 1 cracks the left wing, 2 both wings, 3 the core as well. */
function warden(stage: number): HullDesign {
  const s = new Sketch();
  s.mirrored((side, m) => {
    // The left wing breaks first, then the right.
    const broken = stage >= (side < 0 ? 1 : 2);
    s.poly(
      m([
        [14, -10],
        [52, -26],
        [48, -4],
        [38, 6],
        [22, 12],
      ]),
    );
    s.poly(
      m([
        [22, -6],
        [44, -18],
        [42, -6],
        [27, 4],
      ]),
      "panel",
      broken ? 0.3 : 0.85,
    );
    s.poly(
      m([
        [38, 6],
        [48, -4],
        [47, 16],
        [39, 22],
      ]),
      "panel",
    );
    if (broken) {
      s.line([side * 30, -12], [side * 36, -4], "dark", 3);
      s.line([side * 36, -4], [side * 31, 4], "dark", 3);
      s.line([side * 42, -14], [side * 40, -6], "edge", 1.5);
    }
    s.poly(
      m([
        [16, 4],
        [22, 0],
        [22, -8],
        [17, -6],
      ]),
      "dark",
    );
    s.flame(side * 20, -16, 10);
  });
  s.poly([
    [0, 30],
    [-15, 14],
    [-17, -14],
    [-9, -24],
    [9, -24],
    [17, -14],
    [15, 14],
  ]);
  s.poly(
    [
      [0, 18],
      [-7, 6],
      [0, -8],
      [7, 6],
    ],
    "core",
    0.8,
  );
  if (stage >= 3) {
    s.line([-4, -2], [3, 6], "dark", 2);
    s.line([3, 6], [-2, 13], "dark", 2);
  } else {
    for (const y of [-2, 2, 6]) s.line([-3, y], [3, y], "white", 1, 0.8);
  }
  s.flame(-5, -24, 9);
  s.flame(5, -24, 9);
  const palette = { edge: wardenEdges[stage], base: 0x2a1f3e, panel: 0x4d3870, core: 0xff5aaf };
  return { palette, rotate: 0, shapes: s.shapes };
}

/**
 * The Super Warden, in red and black: heavy wings under stepped armour, twin engine blocks, claws either
 * side of the nose and the beam cannon's bay between them. One unit is one playfield pixel at its shipped
 * width of 300. Its turrets and nose doors move, so they are drawn live (super-warden-art.ts). It breaks up
 * as the Warden does: 1 cracks the left wing, 2 both wings, 3 the core as well.
 */
function superWarden(stage: number): HullDesign {
  const s = new Sketch();
  s.mirrored((side, m) => {
    const broken = stage >= (side < 0 ? 1 : 2);
    // Engine blocks behind the wings.
    s.poly(
      m([
        [50, -40],
        [84, -52],
        [86, -80],
        [54, -80],
      ]),
      "panel",
      1,
    );
    s.poly(
      m([
        [58, -56],
        [78, -62],
        [79, -76],
        [59, -76],
      ]),
      "dark",
      1,
      "accent",
    );
    s.flame(side * 70, -80, 24, 11);
    s.poly(
      m([
        [16, -58],
        [42, -60],
        [42, -78],
        [18, -78],
      ]),
      "panel",
      1,
    );
    s.flame(side * 30, -78, 16, 8);
    // The wing, its forward blade and the claw beside the nose.
    s.poly(
      m([
        [36, -44],
        [96, -64],
        [150, -46],
        [147, -8],
        [130, 24],
        [104, 36],
        [70, 40],
        [40, 30],
      ]),
      "base",
      1,
    );
    s.poly(
      m([
        [131, 22],
        [147, -8],
        [150, 26],
        [144, 62],
        [134, 72],
        [124, 44],
      ]),
      "accent",
      1,
    );
    s.line([side * 137, 6], [side * 138, 58], "edge", 1.4, 0.8);
    s.poly(
      m([
        [28, 26],
        [54, 30],
        [62, 56],
        [50, 81.5],
        [38, 74],
        [33, 50],
      ]),
      "base",
      1,
    );
    s.poly(
      m([
        [36, 34],
        [50, 36],
        [54, 56],
        [48, 70],
        [42, 64],
        [39, 48],
      ]),
      "accent",
      1,
    );
    // Stepped armour over the wing.
    const plate = broken ? 0.35 : 1;
    s.poly(
      m([
        [50, -34],
        [92, -52],
        [114, -46],
        [106, -14],
        [76, 0],
        [50, -6],
      ]),
      "accent",
      plate,
    );
    s.poly(
      m([
        [58, -28],
        [88, -41],
        [98, -37],
        [93, -20],
        [74, -10],
        [58, -13],
      ]),
      "panel",
      plate,
      "accent",
    );
    s.poly(
      m([
        [56, 6],
        [104, -8],
        [122, -4],
        [118, 14],
        [100, 28],
        [62, 30],
      ]),
      "panel",
      1,
    );
    s.poly(
      m([
        [112, -40],
        [142, -36],
        [140, -12],
        [114, -16],
      ]),
      "panel",
      1,
      "accent",
    );
    for (const y of [-34, -28, -22]) s.line([side * 118, y], [side * 137, y + 2], "edge", 1.4, 0.75);
    // Bolts, running lights and the seams between plates.
    for (const at of [
      [54, -30],
      [88, -47],
      [108, -40],
      [102, -16],
      [62, 24],
      [112, 18],
    ] as Point[])
      s.dot([side * at[0], at[1]], 1.5);
    s.dot([side * 145, -40], 2.6, "core");
    s.dot([side * 140, 64], 2.2, "core");
    s.line([side * 44, -20], [side * 50, -20], "edge", 1.4);
    s.line([side * 42, 8], [side * 56, 6], "edge", 1.4);
    if (broken) {
      s.line([side * 62, -36], [side * 78, -22], "core", 2.4);
      s.line([side * 78, -22], [side * 70, -8], "core", 2.4);
      s.line([side * 78, -22], [side * 96, -30], "core", 1.8);
      s.line([side * 104, 0], [side * 92, 16], "core", 2);
      s.poly(
        m([
          [74, -28],
          [86, -26],
          [80, -16],
        ]),
        "dark",
        1,
        "core",
      );
    }
  });
  // The body, its spine and the bridge.
  s.poly(
    [
      [-34, -72],
      [34, -72],
      [46, -42],
      [42, 14],
      [32, 34],
      [-32, 34],
      [-42, 14],
      [-46, -42],
    ],
    "base",
    1,
  );
  s.poly(
    [
      [-17, -66],
      [17, -66],
      [22, -38],
      [13, -8],
      [-13, -8],
      [-22, -38],
    ],
    "accent",
    1,
  );
  s.mirrored((side) => {
    for (const y of [-58, -48, -38, -28]) s.line([side * 26, y], [side * 38, y + 3], "edge", 1.4, 0.75);
  });
  s.poly(
    [
      [0, -56],
      [-8, -42],
      [0, -18],
      [8, -42],
    ],
    "core",
    0.95,
  );
  if (stage >= 3) {
    s.line([-14, -60], [-3, -44], "dark", 2.6);
    s.line([-3, -44], [-9, -30], "dark", 2.6);
    s.line([-3, -44], [12, -34], "dark", 2.2);
    s.line([-24, -50], [-40, -30], "core", 2.2);
    s.line([24, -46], [38, -20], "core", 2.2);
  } else for (const y of [-46, -41, -36]) s.line([-4, y], [4, y], "white", 1.2, 0.8);
  // The beam cannon's bay, with its coils and lens, behind the nose doors.
  s.poly(
    [
      [-30, 2],
      [30, 2],
      [31, 40],
      [22, 68],
      [-22, 68],
      [-31, 40],
    ],
    "dark",
    1,
  );
  for (const [y, half] of [
    [10, 22],
    [18, 23],
    [26, 22],
    [34, 20],
  ])
    s.line([-half, y], [half, y], "accent", 3);
  s.poly(
    [
      [-14, 40],
      [14, 40],
      [11, 64],
      [-11, 64],
    ],
    "core",
    0.9,
  );
  const palette = {
    edge: superWardenEdges[stage],
    base: 0x0b0608,
    panel: 0x35090d,
    accent: 0x8a1519,
    core: 0xffb24a,
  };
  return { palette, hitLift: hitLift.superWarden, rotate: 0, shapes: s.shapes };
}

/** The design of `kind`. `wardenStage` is a Warden's damage stage or, for a scout, which of `scoutSkins` it wears. */
export function hullDesign(kind: HullKind, wardenStage = 0): HullDesign {
  if (kind === "scout") return scout(wardenStage);
  if (kind === "raider") return raider();
  if (kind === "carrier") return carrier();
  if (kind === "frigate") return frigate();
  if (kind === "superWarden") return superWarden(wardenStage);
  return warden(wardenStage);
}

/** Turns a point of the nose-down drawing into the enemy's on-screen orientation. */
function turned(design: HullDesign, [a, b]: Point): Point {
  if (design.rotate === -90) return [b, -a];
  if (design.rotate === 90) return [-b, a];
  return [a, b];
}

type Box = { left: number; right: number; top: number; bottom: number };
const growBox = (box: Box, [x, y]: Point, pad = 0) => {
  box.left = Math.min(box.left, x - pad);
  box.right = Math.max(box.right, x + pad);
  box.top = Math.min(box.top, y - pad);
  box.bottom = Math.max(box.bottom, y + pad);
};
const emptyBox = (): Box => ({ left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity });

/** The solid hull on screen: its panels and gun barrels, without engine flames. */
export function hullBox(design: HullDesign): Box {
  const box = emptyBox();
  for (const shape of design.shapes) {
    if (shape.kind === "poly") shape.points.forEach((p) => growBox(box, turned(design, p)));
    if (shape.kind === "line") [shape.from, shape.to].forEach((p) => growBox(box, turned(design, p)));
  }
  return box;
}

/**
 * The square-pixel texture frame, in drawing units, centred on the hull so the sprite's origin
 * and hit area sit on the hull's centre. It is wide enough for the flames and edge strokes.
 */
export function textureFrame(design: HullDesign) {
  const hull = hullBox(design);
  const drawn = { ...hull };
  for (const shape of design.shapes) {
    if (shape.kind === "flame") {
      growBox(drawn, turned(design, [shape.x - shape.halfWidth, shape.top]));
      growBox(drawn, turned(design, [shape.x + shape.halfWidth, shape.top - shape.length]));
    }
    if (shape.kind === "line")
      [shape.from, shape.to].forEach((p) => growBox(drawn, turned(design, p), shape.width / 2));
    if (shape.kind === "dot") growBox(drawn, turned(design, shape.at), shape.radius);
  }
  const centerX = (hull.left + hull.right) / 2,
    centerY = (hull.top + hull.bottom) / 2;
  const pad = edgeWidth;
  const halfWidth = Math.max(centerX - drawn.left, drawn.right - centerX) + pad;
  const halfHeight = Math.max(centerY - drawn.top, drawn.bottom - centerY) + pad;
  return { centerX, centerY, halfWidth, halfHeight };
}

// Hit tests and the boss's per-frame scaling ask for fits constantly; the designs never change.
const fits = new Map<HullKind, Readonly<{ widthShare: number; aspect: number }>>();

/**
 * How a hull fits its sprite. `widthShare` is the hull's share of the texture width, so a sprite
 * scaled by it draws the hull at the requested width. `aspect` is hull height over hull width.
 */
export function hullFit(kind: HullKind) {
  const cached = fits.get(kind);
  if (cached) return cached;
  const design = hullDesign(kind);
  const hull = hullBox(design);
  const frame = textureFrame(design);
  const width = hull.right - hull.left;
  const fit = { widthShare: width / (frame.halfWidth * 2), aspect: (hull.bottom - hull.top) / width };
  fits.set(kind, fit);
  return fit;
}

/** Scale for a hull sprite whose texture is `textureWidth` wide, so its hull, not its engine flames, spans `width`. */
export function hullScale(textureWidth: number, kind: HullKind, width: number) {
  return width / (textureWidth * hullFit(kind).widthShare);
}

/** Half-size of the hit area for a hull drawn `width` playfield pixels wide. */
export function hullHit(kind: HullKind, width: number) {
  const { aspect } = hullFit(kind);
  return { halfWidth: (width * hitFit) / 2, halfHeight: (width * aspect * hitFit) / 2 };
}

const css = (color: number) => "#" + color.toString(16).padStart(6, "0");

/**
 * Paints a hull centred in a 2D canvas context, `unit` pixels per drawing unit. A flash paints
 * every part lighter, as the newer airframes do when hit. `minimumLine` keeps edges visible when
 * the hull is drawn small.
 */
export function paintHull(
  ctx: CanvasRenderingContext2D,
  design: HullDesign,
  unit: number,
  flash: boolean,
  minimumLine = 0,
) {
  const frame = textureFrame(design);
  const { palette } = design;
  const color = (fill: Fill | "white") => {
    if (fill === "white") return "#ffffff";
    const shown = fill === "dark" ? darkFill : (palette[fill] ?? palette.edge);
    return css(flash ? lift(shown, design.hitLift ?? hitLift.usual) : shown);
  };
  ctx.save();
  ctx.translate(frame.halfWidth * unit, frame.halfHeight * unit);
  ctx.scale(unit, unit);
  ctx.translate(-frame.centerX, -frame.centerY);
  ctx.rotate((design.rotate * Math.PI) / 180);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const path = (points: Point[]) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  };
  const stroke = (width: number) => Math.max(width, minimumLine);
  for (const shape of design.shapes) {
    if (shape.kind === "poly") {
      path(shape.points);
      ctx.globalAlpha = shape.opacity;
      ctx.fillStyle = color(shape.fill);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = stroke(edgeWidth);
      ctx.strokeStyle = color(shape.outline);
      ctx.stroke();
    } else if (shape.kind === "line") {
      ctx.globalAlpha = shape.opacity;
      ctx.lineWidth = stroke(shape.width);
      ctx.strokeStyle = color(shape.color);
      ctx.beginPath();
      ctx.moveTo(...shape.from);
      ctx.lineTo(...shape.to);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (shape.kind === "dot") {
      ctx.fillStyle = color(shape.color);
      ctx.beginPath();
      ctx.arc(shape.at[0], shape.at[1], shape.radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      path([
        [shape.x - shape.halfWidth, shape.top],
        [shape.x + shape.halfWidth, shape.top],
        [shape.x, shape.top - shape.length],
      ]);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = color("edge");
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = stroke(edgeWidth);
      ctx.strokeStyle = color("edge");
      ctx.stroke();
      ctx.lineWidth = stroke(2);
      ctx.strokeStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(shape.x, shape.top - 1);
      ctx.lineTo(shape.x, shape.top - shape.length * 0.65);
      ctx.stroke();
    }
  }
  ctx.restore();
}
