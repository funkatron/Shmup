import { describe, expect, it } from "vitest";
import { recordingInk } from "./handlers/test-context";
import { districtStarts, passSeconds, routeSeconds } from "./meridian";
import { doorsOpen, drawHangar, hangarAge, hangarBay, hangarTimes, hidesLaunch, wardenWaits } from "./patrol-hangar";
import { playfieldHeight } from "./resolution";

const yard = districtStarts.find(({ id }) => id === "yard")!.time;
const { open, launch, close, gone } = hangarTimes;

describe("the patrol Warden's hangar", () => {
  it("comes with each of a district's two Warden passes, and leaves before the third pass", () => {
    expect(hangarAge(yard - 0.1)).toBeUndefined();
    expect(hangarAge(yard)).toBe(0);
    expect(hangarAge(yard + passSeconds + 1)).toBeCloseTo(passSeconds + 1);
    expect(hangarAge(yard + gone)).toBeUndefined();
    expect(hangarAge(yard + 4 * passSeconds + 3)).toBeCloseTo(3);
    const starts = Array.from({ length: routeSeconds }, (_, second) => second).filter((t) => hangarAge(t) === 0);
    expect(starts).toHaveLength(6);
  });

  it("opens its doors before the Warden lifts off and shuts them after", () => {
    expect(doorsOpen(open, true)).toBe(0);
    expect(doorsOpen((open + launch) / 2, true)).toBeCloseTo(0.5);
    expect(doorsOpen(launch, true)).toBe(1);
    expect(doorsOpen(close, true)).toBe(1);
    expect(doorsOpen(close + 2, true)).toBe(0);
  });

  it("clears the sky in front of its launch, and only there", () => {
    // A block's far edge is at the screen's street position 0 at its own route time. The hangar's middle
    // reaches it 385 / 62 seconds after its pass begins, so earlier blocks lie in front of it.
    const hangarBlock = yard + 385 / 62;
    const inFront = (units: number) => hidesLaunch(hangarBlock - units / 62);
    expect(inFront(100)).toBe(true);
    expect(inFront(200)).toBe(true);
    expect(inFront(300)).toBe(false);
    expect(inFront(-150)).toBe(false);
    expect(hidesLaunch(yard + 2.5 * passSeconds)).toBe(false);
  });

  it("shows a Warden waiting only while the doors part, and only when one will launch", () => {
    expect(wardenWaits(open - 0.1, true)).toBe(false);
    expect(wardenWaits((open + launch) / 2, true)).toBe(true);
    // From then on the Warden's own sprite is climbing out.
    expect(wardenWaits(launch, true)).toBe(false);
    expect(wardenWaits((open + launch) / 2, false)).toBe(false);
  });

  it("keeps its doors shut when no Warden launches", () => {
    for (let age = 0; age < gone; age += 0.25) expect(doorsOpen(age, false)).toBe(0);
  });

  /** The drawing calls' points, from filled shapes. */
  const drawnPoints = (age: number, doors: number) => {
    const calls: unknown[][] = [];
    const ink = recordingInk(calls);
    drawHangar(ink, ink, age, doors, 180);
    return calls
      .filter(([name]) => name === "ink.fillPoints")
      .map(([, points]) => points as { x: number; y: number }[]);
  };

  it("scrolls in from above the screen and off its foot, launching in the upper half", () => {
    const rows = (age: number) => drawnPoints(age, 0).flatMap((points) => points.map(({ y }) => y));
    expect(Math.max(...rows(0))).toBeLessThanOrEqual(0);
    expect(Math.min(...rows(gone))).toBeGreaterThanOrEqual(playfieldHeight);
    const mouth = hangarBay(launch, 180);
    expect(mouth.x).toBeCloseTo(180);
    expect(mouth.y).toBeGreaterThan(60);
    expect(mouth.y).toBeLessThan(playfieldHeight / 2);
  });

  it("parts its doors evenly from the middle", () => {
    const widths = (doors: number) => {
      const y = hangarBay(launch, 180).y;
      // Every filled shape lying across the opening's middle, on either side of it.
      return drawnPoints(launch, doors)
        .filter((points) => Math.min(...points.map((p) => p.y)) < y && Math.max(...points.map((p) => p.y)) > y)
        .map((points) => points.map(({ x }) => x))
        .filter((xs) => Math.min(...xs) >= 180 - 0.01 || Math.max(...xs) <= 180 + 0.01);
    };
    const gap = (doors: number) => {
      const right = widths(doors).filter((xs) => Math.min(...xs) >= 180 - 0.01);
      const left = widths(doors).filter((xs) => Math.max(...xs) <= 180 + 0.01);
      return [180 - Math.max(...left.flat()), Math.min(...right.flat()) - 180];
    };
    expect(gap(0)[0]).toBeCloseTo(0);
    const [left, right] = gap(0.5);
    expect(left).toBeCloseTo(right);
    expect(left).toBeGreaterThan(10);
  });
});
