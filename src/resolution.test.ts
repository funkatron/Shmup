import { describe, expect, it } from "vitest";
import { maxRenderScale, renderScale } from "./resolution";

describe("render scale", () => {
  it("matches the device pixels per playfield pixel on an iPad in portrait", () => {
    // 834 × 940 CSS pixels for the playfield at a 2× display: 1.96 CSS px per game px, 3.9 device px.
    expect(renderScale({ cssWidth: 834, cssHeight: 940, devicePixelRatio: 2 })).toBe(4);
  });

  it("stays at 1 on a small 1× display", () => {
    expect(renderScale({ cssWidth: 300, cssHeight: 400, devicePixelRatio: 1 })).toBe(1);
  });

  it("is capped so very large displays do not multiply the fill cost", () => {
    expect(renderScale({ cssWidth: 2560, cssHeight: 1300, devicePixelRatio: 2 })).toBe(maxRenderScale);
  });

  it("falls back to 1 for a missing or zero size", () => {
    expect(renderScale({ cssWidth: 0, cssHeight: 0, devicePixelRatio: 2 })).toBe(1);
    expect(renderScale({ cssWidth: 834, cssHeight: 940, devicePixelRatio: Number.NaN })).toBe(2);
  });

  it("uses a valid ?res override and ignores an invalid one", () => {
    expect(renderScale({ cssWidth: 834, cssHeight: 940, devicePixelRatio: 2, override: "1" })).toBe(1);
    expect(renderScale({ cssWidth: 834, cssHeight: 940, devicePixelRatio: 2, override: "9" })).toBe(maxRenderScale);
    expect(renderScale({ cssWidth: 834, cssHeight: 940, devicePixelRatio: 2, override: "sharp" })).toBe(4);
    expect(renderScale({ cssWidth: 834, cssHeight: 940, devicePixelRatio: 2, override: "2oops" })).toBe(4);
    expect(renderScale({ cssWidth: 834, cssHeight: 940, devicePixelRatio: 2, override: "2.5" })).toBe(4);
  });
});
