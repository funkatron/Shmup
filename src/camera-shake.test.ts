import { describe, expect, it } from "vitest";
import { fallShakes, shakeIntensity } from "./camera-shake";
import { playfieldWidth } from "./resolution";

/** How far Phaser's shake throws the picture, in playfield pixels: intensity × canvas width × zoom. */
const reachInPlayfield = (intensity: number, zoom: number) => intensity * (playfieldWidth * zoom) * zoom;

describe("shakeIntensity", () => {
  it("throws the picture the same playfield distance at every canvas scale", () => {
    for (const { reach } of Object.values(fallShakes)) {
      for (const zoom of [1, 2, 3, 4]) {
        expect(reachInPlayfield(shakeIntensity(reach, zoom), zoom)).toBeCloseTo(reach * playfieldWidth, 6);
      }
    }
  });

  it("shakes a falling tower harder and longer than a hangar", () => {
    expect(fallShakes.tower.reach).toBeGreaterThan(fallShakes.hangar.reach);
    expect(fallShakes.tower.ms).toBeGreaterThan(fallShakes.hangar.ms);
  });

  it("throws a tower's fall about 10 playfield pixels and a hangar's about 6", () => {
    expect(fallShakes.tower.reach * playfieldWidth).toBeCloseTo(10, 0);
    expect(fallShakes.hangar.reach * playfieldWidth).toBeCloseTo(6, 0);
  });
});
