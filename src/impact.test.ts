import { describe, expect, it } from "vitest";
import { bombSamples, cueSamples } from "./impact";

const rate = 48000;
/** A repeatable stand-in for Math.random. */
function seeded(seed = 1) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
/** The highest RMS level over any stretch of `seconds`, stepped 10 ms at a time. */
function loudest(samples: Float32Array, seconds: number) {
  const length = Math.min(samples.length, Math.round(seconds * rate));
  let most = 0;
  for (let start = 0; start + length <= samples.length; start += rate / 100) {
    const stretch = samples.subarray(start, start + length);
    most = Math.max(most, Math.sqrt(stretch.reduce((sum, value) => sum + value * value, 0) / length));
  }
  return most;
}

describe("the super bomb's sound", () => {
  const bomb = bombSamples(rate, seeded());

  it("nearly fills the range without passing it, and starts and ends in silence", () => {
    const peak = bomb.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
    expect(peak).toBeGreaterThanOrEqual(0.9);
    expect(peak).toBeLessThanOrEqual(0.9501);
    expect(Math.abs(bomb[0])).toBeLessThan(0.001);
    expect(Math.abs(bomb.at(-1)!)).toBeLessThan(0.001);
  });

  it("outlasts the light, and is at least twice as loud as losing a ship", () => {
    expect(bomb.length / rate).toBeCloseTo(2.2);
    expect(loudest(bomb, 0.3)).toBeGreaterThanOrEqual(2 * loudest(cueSamples(rate, "playerDown", seeded()), 0.3));
  });
});
