import { describe, expect, it } from "vitest";
import { hitFit, hullBox, hullDesign, hullFit, hullHit, paintHull, textureFrame, type HullKind } from "./hull-art";

const kinds: HullKind[] = ["scout", "raider", "carrier", "frigate", "warden", "superWarden"];

describe("hull textures", () => {
  it.each(kinds)("centres the %s texture on its hull, with room for flames and edges", (kind) => {
    const design = hullDesign(kind);
    const hull = hullBox(design);
    const frame = textureFrame(design);
    expect(frame.centerX).toBeCloseTo((hull.left + hull.right) / 2);
    expect(frame.centerY).toBeCloseTo((hull.top + hull.bottom) / 2);
    expect(frame.halfWidth).toBeGreaterThan((hull.right - hull.left) / 2);
    expect(frame.halfHeight).toBeGreaterThan((hull.bottom - hull.top) / 2);
  });

  it("points the scout's nose right and the carrier's left, along their flight", () => {
    // The nose tip is the farthest hull point; the engine flame sits behind it.
    const scout = hullBox(hullDesign("scout"));
    const carrier = hullBox(hullDesign("carrier"));
    expect(scout.right).toBeCloseTo(44);
    expect(carrier.left).toBeCloseTo(-44);
  });

  it.each(kinds)("paints the %s hull centred in its canvas, in its on-screen orientation", (kind) => {
    // Track the canvas transform the way a browser does, so rotated hulls are checked in canvas pixels.
    const unit = 4;
    let matrix = [1, 0, 0, 1, 0, 0];
    const stack: number[][] = [];
    const multiply = ([a, b, c, d, e, f]: number[], [g, h, i, j, k, l]: number[]) => [
      a * g + c * h,
      b * g + d * h,
      a * i + c * j,
      b * i + d * j,
      a * k + c * l + e,
      b * k + d * l + f,
    ];
    const painted = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    const mark = (x: number, y: number) => {
      const [a, b, c, d, e, f] = matrix;
      const px = a * x + c * y + e,
        py = b * x + d * y + f;
      painted.left = Math.min(painted.left, px);
      painted.right = Math.max(painted.right, px);
      painted.top = Math.min(painted.top, py);
      painted.bottom = Math.max(painted.bottom, py);
    };
    const methods: Record<string, (...args: number[]) => void> = {
      save: () => stack.push(matrix),
      restore: () => (matrix = stack.pop() ?? matrix),
      translate: (x, y) => (matrix = multiply(matrix, [1, 0, 0, 1, x, y])),
      scale: (x, y) => (matrix = multiply(matrix, [x, 0, 0, y, 0, 0])),
      rotate: (angle) =>
        (matrix = multiply(matrix, [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0])),
      moveTo: mark,
      lineTo: mark,
    };
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (target, key) => methods[key as string] ?? (key in target ? target[key as string] : () => {}),
      set: (target, key, value) => ((target[key as string] = value), true),
    }) as unknown as CanvasRenderingContext2D;
    // Panels and barrels only: the parts `hullBox` measures, without flames reaching behind.
    const full = hullDesign(kind);
    const design = { ...full, shapes: full.shapes.filter((shape) => shape.kind === "poly" || shape.kind === "line") };
    const frame = textureFrame(design);
    const hull = hullBox(design);
    paintHull(ctx, design, unit, false);
    expect((painted.left + painted.right) / 2).toBeCloseTo(frame.halfWidth * unit);
    expect((painted.top + painted.bottom) / 2).toBeCloseTo(frame.halfHeight * unit);
    expect(painted.right - painted.left).toBeCloseTo((hull.right - hull.left) * unit);
    expect(painted.bottom - painted.top).toBeCloseTo((hull.bottom - hull.top) * unit);
  });

  it("paints a hit flash entirely in white", () => {
    const fills: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (target, key) => (key in target ? target[key as string] : () => {}),
      set: (target, key, value) => {
        if (key === "fillStyle" || key === "strokeStyle") fills.push(value);
        target[key as string] = value;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    paintHull(ctx, hullDesign("frigate"), 1, true);
    expect(new Set(fills)).toEqual(new Set(["#ffffff"]));
  });

  it("lights the Super Warden up on a hit without turning it white", () => {
    const fills: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (target, key) => (key in target ? target[key as string] : () => {}),
      set: (target, key, value) => {
        if (key === "fillStyle") fills.push(value);
        target[key as string] = value;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    paintHull(ctx, hullDesign("superWarden"), 1, true);
    expect(fills).not.toContain("#ffffff");
    expect(fills).not.toContain("#0b0608");
  });

  it.each(["warden", "superWarden"] as const)("keeps the %s frame the same through every damage stage", (kind) => {
    const frames = [0, 1, 2, 3].map((stage) => textureFrame(hullDesign(kind, stage)));
    for (const frame of frames) expect(frame).toEqual(frames[0]);
  });

  it.each(["warden", "superWarden"] as const)("shifts the %s edge colour as it cracks", (kind) => {
    const edges = [0, 1, 2, 3].map((stage) => hullDesign(kind, stage).palette.edge);
    expect(new Set(edges).size).toBe(4);
  });
});

describe("hit areas", () => {
  it.each(kinds)("keeps the %s hit area inside its hull and centred on it", (kind) => {
    const { aspect, widthShare } = hullFit(kind);
    const hit = hullHit(kind, 100);
    expect(hit.halfWidth).toBeCloseTo((100 * hitFit) / 2);
    expect(hit.halfWidth).toBeLessThan(50);
    expect(hit.halfHeight).toBeLessThan((100 * aspect) / 2);
    expect(widthShare).toBeGreaterThan(0.5);
    expect(widthShare).toBeLessThanOrEqual(1);
  });

  it("grows with the drawn width", () => {
    expect(hullHit("raider", 120).halfHeight).toBeCloseTo(hullHit("raider", 60).halfHeight * 2);
  });
});
