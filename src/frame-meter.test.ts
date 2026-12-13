import { describe, expect, it } from "vitest";
import { arrivalSecond, FrameMeter, slowFrameMs, slowMomentLines } from "./frame-meter";

const feed = (meter: FrameMeter, frames: number[], routeSecond: number) => {
  for (const ms of frames) meter.record(ms, routeSecond);
};

describe("frame meter", () => {
  it("reports frames per second and the slowest frame for each completed second", () => {
    const meter = new FrameMeter();
    expect(meter.lastSecond).toBeUndefined();
    feed(meter, Array(59).fill(1000 / 60), 3);
    expect(meter.lastSecond).toBeUndefined();
    feed(meter, [1000 / 60, 20], 3);
    expect(meter.lastSecond).toMatchObject({ frames: 61, worstMs: 20 });
  });

  it("remembers a second whose slowest frame reaches the slow threshold, with its route time", () => {
    const meter = new FrameMeter();
    feed(meter, [...Array(40).fill(20), slowFrameMs + 10, ...Array(20).fill(20)], 171);
    expect(meter.slowMoments()).toEqual([expect.objectContaining({ routeSecond: 171, worstMs: slowFrameMs + 10 })]);
  });

  it("does not count a frame just under the threshold as slow, even when it rounds up to it", () => {
    const meter = new FrameMeter();
    feed(meter, [slowFrameMs - 0.4, ...Array(60).fill(1000 / 60)], 12);
    expect(meter.lastSecond?.worstMs).toBe(slowFrameMs);
    expect(meter.slowMoments()).toEqual([]);
  });

  it("does not remember smooth seconds", () => {
    const meter = new FrameMeter();
    feed(meter, Array(130).fill(1000 / 60), 10);
    expect(meter.slowMoments()).toEqual([]);
  });

  it("keeps only the worst moments, in route order", () => {
    const meter = new FrameMeter(2);
    for (const [second, worst] of [
      [10, 40],
      [20, 90],
      [30, 50],
    ]) {
      feed(meter, [worst, ...Array(Math.ceil((1000 - worst) / 20)).fill(20)], second);
    }
    expect(meter.slowMoments().map((moment) => moment.routeSecond)).toEqual([20, 30]);
  });

  it("ignores frames longer than a second, such as returning from a hidden tab", () => {
    const meter = new FrameMeter();
    meter.record(5000, 50);
    expect(meter.lastSecond).toBeUndefined();
    expect(meter.slowMoments()).toEqual([]);
  });
});

describe("slow moment text", () => {
  it("names the route time and district of each slow second", () => {
    const lines = slowMomentLines([{ routeSecond: 171, frames: 41, worstMs: 52 }]);
    expect(lines[0]).toContain(String(slowFrameMs));
    expect(lines[1]).toBe("- 2:51 Lower Valley: 41 fps, slowest frame 52 ms");
  });

  it("joins slow seconds in a row into one span with its lowest rate and slowest frame", () => {
    const lines = slowMomentLines([
      { routeSecond: 171, frames: 50, worstMs: 40 },
      { routeSecond: 172, frames: 41, worstMs: 52 },
      { routeSecond: 173, frames: 45, worstMs: 38 },
      { routeSecond: 190, frames: 55, worstMs: 35 },
    ]);
    expect(lines.slice(1)).toEqual([
      "- 2:51–2:53 Lower Valley: as low as 41 fps, slowest frame 52 ms",
      "- 3:10 Lower Valley: 55 fps, slowest frame 35 ms",
    ]);
  });

  it("names both districts when a span crosses into the valley", () => {
    const lines = slowMomentLines([
      { routeSecond: 158, frames: 30, worstMs: 60 },
      { routeSecond: 159, frames: 30, worstMs: 60 },
      { routeSecond: 160, frames: 25, worstMs: 70 },
    ]);
    expect(lines[1]).toBe("- 2:38–2:40 Switchyard to Lower Valley: as low as 25 fps, slowest frame 70 ms");
  });

  it("names the opening fly-in instead of a route time, as one line", () => {
    const lines = slowMomentLines([
      { routeSecond: arrivalSecond, frames: 20, worstMs: 90 },
      { routeSecond: arrivalSecond, frames: 25, worstMs: 70 },
      { routeSecond: 0, frames: 50, worstMs: 40 },
    ]);
    expect(lines.slice(1)).toEqual([
      "- opening fly-in: as low as 20 fps, slowest frame 90 ms",
      "- 0:00 Neon Port: 50 fps, slowest frame 40 ms",
    ]);
  });

  it("says when no second was slow", () => {
    expect(slowMomentLines([])).toEqual([expect.stringContaining("none")]);
  });
});
