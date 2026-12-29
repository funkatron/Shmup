import { describe, expect, it } from "vitest";
import { reaperArrivals } from "./encounters";
import { groundEntries, groundScript, groundScriptProblems, groundTruce } from "./ground-script";
import { passSeconds, route, routeCurtains, routeSeconds } from "./meridian";

describe("the ground script", () => {
  it("is sound: out of every heavy's entrance, on the screen, and done before the Super Warden", () => {
    expect(groundScriptProblems()).toEqual([]);
  });

  it("finds what is wrong with a bad line", () => {
    expect(groundScriptProblems([{ time: 121, kind: "flak", x: 0 }])[0]).toMatch(/entrance/);
    expect(groundScriptProblems([{ time: 25, kind: "flak", x: 300 }])[0]).toMatch(/off the screen/);
    expect(groundScriptProblems([{ time: routeSeconds - 1, kind: "flak", x: 0 }])[0]).toMatch(/too late/);
  });

  // Edward, 2026-12-29: "Steady background", a few in almost every pass.
  it("has something on the ground in almost every pass without a heavy, the opening and the valley apart", () => {
    const heavy = (pass: number) =>
      route[pass].patrol || reaperArrivals().some(({ time }) => Math.floor(time / passSeconds) === pass);
    const passes = route.flatMap((section, pass) =>
      section.id !== "valley" && pass > 1 && !heavy(pass) ? [pass] : [],
    );
    const met = passes.filter((pass) => groundEntries.some(({ time }) => Math.floor(time / passSeconds) === pass));
    expect(met.length).toBeGreaterThanOrEqual(passes.length * 0.9);
  });

  it("names no pass a district does not have", () => {
    for (const [id, lines] of Object.entries(groundScript)) {
      const passes = route.filter((section) => section.id === id).length;
      for (const [pass, beat] of lines) {
        expect(pass).toBeLessThan(passes);
        expect(beat).toBeLessThan(passSeconds);
      }
    }
  });

  it("calls a truce around each curtain, and only there", () => {
    const [{ time }] = routeCurtains;
    expect(groundTruce(time - 0.5)).toBe(true);
    expect(groundTruce(time + 2)).toBe(true);
    expect(groundTruce(time - 3)).toBe(false);
    expect(groundTruce(time + 4)).toBe(false);
  });
});
