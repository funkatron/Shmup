// Filled hulls for the scout, raider, carrier, frigate and Warden, in the same style as the
// newer airframes in enemy-art.ts: a dark hull with a lit edge, lighter panels, dark intakes,
// a bright canopy and engine flames. Each hull is painted once into a texture, so it costs no
// more per frame than the traced outlines it replaces. Designs were approved by Edward on the
// enemy redesign art board (2026-12-13).

type Point = [number, number];
type Fill = "base" | "panel" | "edge" | "dark" | "core";
type Shape =
  | { kind: "poly"; points: Point[]; fill: Fill; opacity: number }
  | { kind: "line"; from: Point; to: Point; color: Fill | "white"; width: number; opacity: number }
  | { kind: "dot"; at: Point; radius: number; color: Fill }
  | { kind: "flame"; x: number; top: number; length: number };

export type HullKind = "scout" | "raider" | "carrier" | "frigate" | "warden";
export type Palette = { edge: number; base: number; panel: number; core?: number };
export type HullDesign = {
  palette: Palette;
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
const wardenEdges = [0xc79bff, 0xd29aff, 0xf08dc7, 0xff887a];

class Sketch {
  shapes: Shape[] = [];
  poly(points: Point[], fill: Fill = "base", opacity = 0.85) {
    this.shapes.push({ kind: "poly", points, fill, opacity });
  }
  line(from: Point, to: Point, color: Fill | "white" = "edge", width = 1.5, opacity = 1) {
    this.shapes.push({ kind: "line", from, to, color, width, opacity });
  }
  dot(at: Point, radius: number, color: Fill = "edge") {
    this.shapes.push({ kind: "dot", at, radius, color });
  }
  flame(x: number, top: number, length: number) {
    this.shapes.push({ kind: "flame", x, top, length });
  }
  /** Draws a part on both sides of the centre line. */
  mirrored(draw: (side: number, mirror: (points: Point[]) => Point[]) => void) {
    for (const side of [-1, 1]) draw(side, (points) => points.map(([a, b]) => [a * side, b] as Point));
  }
}

function scout(): HullDesign {
  const s = new Sketch();
  s.mirrored((_, m) => {
    s.poly(
      m([
        [6, 8],
        [42, -22],
        [34, -30],
        [6, -18],
      ]),
    );
    s.poly(
      m([
        [10, -4],
        [30, -22],
        [26, -26],
        [10, -15],
      ]),
      "panel",
    );
  });
  s.poly([
    [0, 44],
    [-8, 10],
    [-7, -26],
    [7, -26],
    [8, 10],
  ]);
  s.poly(
    [
      [0, 30],
      [-4, 14],
      [4, 14],
    ],
    "edge",
    0.65,
  );
  s.mirrored((_, m) =>
    s.poly(
      m([
        [3, -4],
        [7, -8],
        [7, -18],
        [3, -16],
      ]),
      "dark",
    ),
  );
  s.flame(0, -26, 14);
  return { palette: { edge: 0xff9961, base: 0x3a2418, panel: 0x6b3f26 }, rotate: -90, shapes: s.shapes };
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

export function hullDesign(kind: HullKind, wardenStage = 0): HullDesign {
  if (kind === "scout") return scout();
  if (kind === "raider") return raider();
  if (kind === "carrier") return carrier();
  if (kind === "frigate") return frigate();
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
      growBox(drawn, turned(design, [shape.x - flameHalfWidth, shape.top]));
      growBox(drawn, turned(design, [shape.x + flameHalfWidth, shape.top - shape.length]));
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
 * every part white, as the newer airframes do when hit. `minimumLine` keeps edges visible when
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
    if (flash || fill === "white") return "#ffffff";
    if (fill === "dark") return css(darkFill);
    return css(palette[fill] ?? palette.edge);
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
      ctx.strokeStyle = color("edge");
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
        [shape.x - flameHalfWidth, shape.top],
        [shape.x + flameHalfWidth, shape.top],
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
