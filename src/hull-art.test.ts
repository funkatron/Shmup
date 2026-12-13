import { describe, expect, it } from "vitest";
import { hitFit, hullBox, hullDesign, hullFit, hullHit, paintHull, textureFrame, type HullKind } from "./hull-art";

const kinds: HullKind[] = ["scout", "raider", "carrier", "frigate", "warden"];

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

  it("keeps the Warden's frame the same through every damage stage, so it never jumps in size", () => {
    const frames = [0, 1, 2, 3].map((stage) => textureFrame(hullDesign("warden", stage)));
    for (const frame of frames) expect(frame).toEqual(frames[0]);
  });

  it("shifts the Warden's edge colour as it cracks", () => {
    const edges = [0, 1, 2, 3].map((stage) => hullDesign("warden", stage).palette.edge);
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
