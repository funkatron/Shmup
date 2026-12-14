import { describe, expect, it } from "vitest";
import { beamDelta, beamOutline, beamWidthAt, wardenCoreShare, wardenNoseDepth } from "./beam-delta";
import { hullDesign } from "./hull-art";

describe("beam delta", () => {
  const delta = beamDelta(20, 80, 100);

  it("leaves the shooter at the emitter's width and reaches full width at the end of the flare", () => {
    expect(beamWidthAt(0, 80, delta)).toBeCloseTo(20);
    expect(beamWidthAt(50, 80, delta)).toBeCloseTo(50);
    expect(beamWidthAt(100, 80, delta)).toBeCloseTo(80);
    expect(beamWidthAt(400, 80, delta)).toBeCloseTo(80);
  });

  it("never narrows behind the muzzle or widens past full width", () => {
    expect(beamWidthAt(-30, 80, delta)).toBeCloseTo(20);
    expect(beamWidthAt(1e6, 80, delta)).toBeCloseTo(80);
  });

  it("keeps the same shape when the beam fades in or out", () => {
    // A beam at a quarter strength is a quarter as wide all along, muzzle included.
    for (const d of [0, 30, 100, 300]) expect(beamWidthAt(d, 20, delta)).toBeCloseTo(beamWidthAt(d, 80, delta) / 4);
  });

  it("stays square when the emitter is as wide as the beam or wider", () => {
    for (const muzzle of [80, 200]) {
      const square = beamDelta(muzzle, 80, 100);
      expect(beamWidthAt(0, 80, square)).toBeCloseTo(80);
    }
  });

  it("stays square with no flare", () => {
    expect(beamWidthAt(0, 80, beamDelta(20, 80, 0))).toBeCloseTo(80);
  });

  it("outlines a beam heading straight down as a delta, then a band", () => {
    const outline = beamOutline({ x: 100, y: 50 }, 0, 1, 0, 300, 80, delta);
    // One side out at the muzzle, the end of the flare and the tip, then the other side back.
    expect(outline).toHaveLength(6);
    const xs = outline.map((p) => p.x),
      ys = outline.map((p) => p.y);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(80);
    expect(ys[0]).toBeCloseTo(50);
    expect(Math.abs(outline[0].x - outline[5].x)).toBeCloseTo(20);
    expect(Math.abs(outline[1].x - outline[4].x)).toBeCloseTo(80);
    expect(ys[2]).toBeCloseTo(350);
  });

  it("outlines a stretch that starts past the flare as a plain band", () => {
    const outline = beamOutline({ x: 0, y: 0 }, 1, 0, 150, 250, 80, delta);
    expect(outline).toHaveLength(4);
    for (const p of outline) expect(Math.abs(p.y)).toBeCloseTo(40);
  });

  it("takes the Warden's muzzle from the width of its core in the hull drawing", () => {
    const design = hullDesign("warden");
    const xs = (fill: string) =>
      design.shapes.flatMap((s) => (s.kind === "poly" && s.fill === fill ? s.points.map(([x]) => x) : []));
    const span = (values: number[]) => Math.max(...values) - Math.min(...values);
    const hull = [...xs("base"), ...xs("panel")];
    expect(wardenCoreShare).toBeCloseTo(span(xs("core")) / span(hull));
  });

  it("starts the Warden's beam at the centre of its core, behind the nose tip", () => {
    const design = hullDesign("warden");
    const points = (fill: string) =>
      design.shapes.flatMap((s) => (s.kind === "poly" && s.fill === fill ? s.points : []));
    const hull = [...points("base"), ...points("panel")];
    const core = points("core").map(([, y]) => y);
    const coreCentre = (Math.max(...core) + Math.min(...core)) / 2;
    const noseTip = Math.max(...hull.map(([, y]) => y));
    const hullWidth = Math.max(...hull.map(([x]) => x)) - Math.min(...hull.map(([x]) => x));
    expect(wardenNoseDepth).toBeCloseTo((noseTip - coreCentre) / hullWidth);
  });
});
