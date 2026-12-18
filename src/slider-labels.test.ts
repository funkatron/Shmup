import { describe, expect, it } from "vitest";
import { enemyBehaviorParams } from "./enemy-tuning";

// Edward could not tell what a distance was measured from ("150 pixels from where, the top?",
// 2026-12-18), so every position slider names its zero point.
const allParams = Object.entries(enemyBehaviorParams).flatMap(([enemy, params]) =>
  params.map((param) => ({ enemy, ...param })),
);
const heightKeys = ["height", "top"];
const reachKeys = ["sweep", "sway", "weave", "bob"];
const angleSpreadKeys = ["fanSpread", "spread", "curtainWidth"];

describe("enemy slider labels", () => {
  it("say that every height counts down from the top of the screen", () => {
    const heights = allParams.filter((param) => heightKeys.includes(param.key));
    expect(heights.length).toBeGreaterThan(0);
    for (const param of heights) expect(param.label, param.enemy).toContain("below the top of the screen");
  });

  it("say where every side-to-side reach is measured from", () => {
    const reaches = allParams.filter((param) => reachKeys.includes(param.key));
    expect(reaches.length).toBeGreaterThan(0);
    for (const param of reaches) expect(param.label, param.enemy).toMatch(/either side of|above and below/);
  });

  it("say that every fan or salvo spread is measured between its outermost shots", () => {
    // The stalker's `spread` is a distance in pixels, not a fan, so only the angles and the curtain count.
    const spreads = allParams.filter(
      (param) => angleSpreadKeys.includes(param.key) && (param.unit === "°" || param.key === "curtainWidth"),
    );
    expect(spreads.length).toBeGreaterThan(0);
    for (const param of spreads) expect(param.label, param.enemy).toMatch(/between the outermost/);
  });
});
