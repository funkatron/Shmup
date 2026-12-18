import { describe, expect, it } from "vitest";
import { formationHud, formationNames } from "../formation-hud";
import { recordingInk } from "../handlers/test-context";
import { FormationStrip } from "./formation-strip";

const frame = 1 / 60;

function makeStrip() {
  const calls: unknown[][] = [];
  return { strip: new FormationStrip(), ink: recordingInk(calls), calls };
}
const alphaOf = (calls: unknown[][]) => calls.filter(([name]) => name === "ink.setAlpha").at(-1)?.[1];
const drawing = (calls: unknown[][]) => calls.filter(([name]) => name !== "ink.setAlpha");

describe("formation strip", () => {
  it("starts on Ahead and cycles through every formation back to it, Free last", () => {
    const { strip } = makeStrip();
    expect(strip.name).toBe("Ahead");
    const seen = formationNames.map(() => strip.cycle());
    expect(seen).toEqual([...formationNames.slice(1), "Ahead"]);
    expect(seen.at(-2)).toBe("Free");
  });

  it("shows after a change of formation, then hides once its time is up", () => {
    const { strip, ink, calls } = makeStrip();
    strip.draw(ink, formationHud.showSeconds, 2);
    strip.draw(ink, frame, 2);
    expect(alphaOf(calls)).toBe(0);
    strip.cycle();
    strip.draw(ink, frame, 2);
    expect(alphaOf(calls)).toBe(1);
    strip.draw(ink, formationHud.showSeconds, 2);
    strip.draw(ink, frame, 2);
    expect(alphaOf(calls)).toBe(0);
  });

  it("shows when the number of flying drones changes", () => {
    const { strip, ink, calls } = makeStrip();
    strip.draw(ink, formationHud.showSeconds + 1, 2);
    strip.draw(ink, frame, 2);
    expect(alphaOf(calls)).toBe(0);
    strip.draw(ink, frame, 3);
    expect(alphaOf(calls)).toBe(1);
  });

  it("redraws only when the lit formation or its visibility changes", () => {
    const { strip, ink, calls } = makeStrip();
    strip.draw(ink, frame, 2);
    expect(drawing(calls).length).toBeGreaterThan(0);
    calls.length = 0;
    strip.draw(ink, frame, 2);
    expect(drawing(calls)).toEqual([]);
    strip.cycle();
    strip.draw(ink, frame, 2);
    expect(drawing(calls).length).toBeGreaterThan(0);
  });

  it("lights and underlines only the current formation, dimming the rest", () => {
    const { strip, ink, calls } = makeStrip();
    strip.cycle();
    strip.draw(ink, frame, 2);
    const droneFills = calls.filter(([name]) => name === "ink.fillStyle").map(([, , alpha]) => alpha);
    expect(droneFills.filter((alpha) => alpha === 1)).toHaveLength(1);
    expect(droneFills.filter((alpha) => (alpha as number) < 1)).toHaveLength(formationNames.length - 1);
    const underline = calls.filter(([name]) => name === "ink.lineBetween");
    expect(underline).toHaveLength(1);
    // The underline sits under the second pictogram, Defensive's, left of the strip's centre.
    expect(underline[0][1] as number).toBeLessThan(180);
  });

  it("draws nothing with no drones flying", () => {
    const { strip, ink, calls } = makeStrip();
    strip.cycle();
    strip.draw(ink, frame, 0);
    expect(alphaOf(calls)).toBe(0);
    expect(drawing(calls).filter(([name]) => name !== "ink.clear")).toEqual([]);
  });

  it("returns to Ahead, hidden, on reset", () => {
    const { strip, ink, calls } = makeStrip();
    strip.cycle();
    strip.draw(ink, frame, 2);
    strip.reset();
    expect(strip.name).toBe("Ahead");
    calls.length = 0;
    strip.draw(ink, frame, 0);
    expect(alphaOf(calls)).toBe(0);
  });
});
