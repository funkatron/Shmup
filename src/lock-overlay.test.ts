import { describe, expect, it } from "vitest";
import { drawLockBrackets, drawLockLine, drawRadar, radarColor, type LockInk } from "./lock-overlay";
import { radarForLevel, radarHalfAngle, radarPulse, radarRange, radarRules } from "./missile-radar";

// A recording stand-in for Phaser's Graphics: each call becomes [name, ...arguments].
function recorder() {
  const calls: [string, ...number[]][] = [];
  const record =
    (name: string) =>
    (...values: number[]) =>
      calls.push([name, ...values]);
  const ink: LockInk = {
    lineStyle: record("lineStyle"),
    fillStyle: record("fillStyle"),
    beginPath: record("beginPath"),
    arc: record("arc"),
    strokePath: record("strokePath"),
    slice: record("slice"),
    fillPath: record("fillPath"),
    lineBetween: record("lineBetween"),
  };
  return { ink, calls, named: (name: string) => calls.filter(([n]) => n === name) };
}

describe("lock line", () => {
  it("dashes from the nose toward the lock, a 3 px dash every 8 px", () => {
    const { ink, named } = recorder();
    drawLockLine(ink, { x: 0, y: 0 }, { x: 0, y: -20 }, 0x123456);
    expect(named("lineStyle")).toEqual([["lineStyle", 1.5, 0x123456, 0.8]]);
    const dashes = named("lineBetween").map(([, , y1, , y2]) => [y1, y2]);
    expect(dashes).toEqual([
      [0, -3],
      [-8, -11],
      [-16, -19],
    ]);
  });

  it("cuts the last dash short at the lock", () => {
    const { ink, named } = recorder();
    drawLockLine(ink, { x: 10, y: 0 }, { x: 20, y: 0 }, 1);
    const last = named("lineBetween").at(-1)!;
    expect(last[3]).toBeCloseTo(20, 9);
  });

  it("draws nothing when the lock sits on the nose", () => {
    const { ink, calls } = recorder();
    drawLockLine(ink, { x: 5, y: 5 }, { x: 5, y: 5 }, 1);
    expect(calls).toEqual([]);
  });
});

describe("lock brackets", () => {
  it("puts a corner at each side and end with arms pointing inward", () => {
    const { ink, named } = recorder();
    drawLockBrackets(ink, { x: 100, y: 50 }, 20, 10, 0xabcdef);
    expect(named("lineStyle")).toEqual([["lineStyle", 1, 0xabcdef, 0.9]]);
    const lines = named("lineBetween");
    expect(lines).toHaveLength(8);
    const corners = new Set(lines.map(([, x, y]) => `${x},${y}`));
    expect(corners).toEqual(new Set(["80,40", "80,60", "120,40", "120,60"]));
    for (const [, x1, y1, x2, y2] of lines) {
      expect(Math.abs(x2 - 100)).toBeLessThanOrEqual(Math.abs(x1 - 100));
      expect(Math.abs(y2 - 50)).toBeLessThanOrEqual(Math.abs(y1 - 50));
      expect(Math.hypot(x2 - x1, y2 - y1)).toBe(4);
    }
  });
});

describe("radar", () => {
  const nose = { x: 180, y: 380 };

  it("fills the cone from straight up to the radar's range", () => {
    const rules = radarForLevel(4);
    const { ink, named } = recorder();
    drawRadar(ink, nose, rules, 0);
    const half = radarHalfAngle(rules);
    expect(named("slice")).toEqual([
      ["slice", nose.x, nose.y, radarRange(rules), -Math.PI / 2 - half, -Math.PI / 2 + half],
    ]);
    expect(named("fillStyle")[0].slice(1, 2)).toEqual([radarColor]);
  });

  it("draws the pulse at its radius, brighter than the trail, with trail arcs only where they have room", () => {
    const rules = radarRules;
    const { ink, calls } = recorder();
    const seconds = 0.3;
    drawRadar(ink, nose, rules, seconds);
    const pulse = radarPulse(seconds, rules);
    const arcs = calls.flatMap((call, i) => (call[0] === "arc" ? [{ radius: call[3], style: calls[i - 2] }] : []));
    expect(arcs.at(-1)!.radius).toBeCloseTo(pulse.radius, 9);
    const pulseAlpha = arcs.at(-1)!.style[3];
    for (const trail of arcs.slice(0, -1)) {
      expect(trail.radius).toBeLessThan(pulse.radius);
      expect(trail.radius).toBeGreaterThan(0);
      expect(trail.style[3]).toBeLessThan(pulseAlpha);
    }
  });
});
