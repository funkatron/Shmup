import { describe, expect, it } from "vitest";
import { flightShips, scoutFlights, type ScoutFlight } from "./encounters";
import { reinforcementFlights } from "./reinforcements";
import {
  scoutPathPlace,
  scoutPathSeconds,
  scoutSkin,
  spiralRules,
  spiralSeconds,
  stationDiveTime,
  stationRules,
  type ScoutPath,
} from "./scout-paths";

const slot = { index: 0, count: 1, lag: 0, row: 0, last: 0 };
const onScreen = ({ x, y }: { x: number; y: number }) => x > 0 && x < 360 && y > 0 && y < 480;
const paths = ["arch", "loop", "spiral", "station"] as const;

describe("a scout's path", () => {
  it.each(paths)("%s begins and ends off the screen, and is on it in between", (path) => {
    const seconds = scoutPathSeconds(path, slot);
    expect(onScreen(scoutPathPlace(path, 0, slot))).toBe(false);
    expect(onScreen(scoutPathPlace(path, seconds - 0.01, slot))).toBe(false);
    expect(onScreen(scoutPathPlace(path, seconds / 2, slot))).toBe(true);
    expect(scoutPathPlace(path, seconds - 0.01, slot).done).toBe(false);
    expect(scoutPathPlace(path, seconds + 0.01, slot).done).toBe(true);
  });

  it.each(paths)("%s never jumps: a sixtieth of a second moves it less than twelve pixels", (path) => {
    const seconds = scoutPathSeconds(path, slot);
    for (let age = 0; age < seconds - 1 / 60; age += 1 / 60) {
      const a = scoutPathPlace(path, age, slot, 300);
      const b = scoutPathPlace(path, age + 1 / 60, slot, 300);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(12);
    }
  });

  it("keeps the arch, the loop and the ring above the fighter's part of the screen", () => {
    for (const path of ["arch", "loop", "spiral"] as const)
      for (let age = 0; age < scoutPathSeconds(path, slot); age += 0.05) {
        const { x, y } = scoutPathPlace(path, age, slot);
        if (x > 0 && x < 360) expect(y).toBeLessThan(330);
      }
  });

  it("goes round the loop: for a moment it flies back the way it came", () => {
    const xs = Array.from({ length: 200 }, (_, i) => scoutPathPlace("loop", (i / 200) * 3.6, slot).x);
    expect(xs.some((x, i) => i > 0 && x < xs[i - 1])).toBe(true);
    expect(xs.at(-1)!).toBeGreaterThan(xs[0]);
  });
});

// Gyruss: in from the distance, round, and out.
describe("the spiral", () => {
  it("comes in small from far out, circles the ring at full size, and leaves up and to the right", () => {
    const { centre, ring, inward, circling } = spiralRules;
    expect(scoutPathPlace("spiral", 0.05, slot).scale).toBeLessThan(0.7);
    for (let age = inward; age < inward + circling; age += 0.1) {
      const { x, y, scale } = scoutPathPlace("spiral", age, slot);
      expect(Math.hypot(x - centre.x, y - centre.y)).toBeCloseTo(ring);
      expect(scale).toBeCloseTo(1);
    }
    const last = scoutPathPlace("spiral", spiralSeconds - 0.01, slot);
    expect(last.x).toBeGreaterThan(360);
    expect(last.y).toBeLessThan(0);
  });

  it("spaces a flight round the ring, so it circles as a ring", () => {
    const ships = flightShips(scoutFlights.ring[0]);
    const at = spiralRules.inward + ships.at(-1)!.slot.lag + 0.2;
    const angles = ships.map(({ slot: place }) => {
      const { x, y } = scoutPathPlace("spiral", at - place.lag, place);
      return Math.atan2(y - spiralRules.centre.y, x - spiralRules.centre.x);
    });
    expect(new Set(angles.map((angle) => angle.toFixed(1))).size).toBe(ships.length);
  });
});

// Galaga: fly in, take station in rows, then dive one by one.
describe("the station", () => {
  const flights = scoutFlights.ranks;
  const ships = flights.flatMap((flown) => flightShips(flown).map(({ slot: place }) => ({ place, flown })));

  it("gives every scout of both rows a place of its own, the rows one above the other", () => {
    const held = ships.map(({ place }) => scoutPathPlace("station", stationRules.arrive + 0.01, place));
    const rows = new Set(held.map(({ y }) => Math.round(y)));
    expect(rows.size).toBe(2);
    for (const row of rows) {
      const xs = held.filter(({ y }) => Math.round(y) === row).map(({ x }) => x);
      expect(new Set(xs.map((x) => Math.round(x))).size).toBe(xs.length);
    }
  });

  it("holds until the whole flight is in, facing down the screen, then dives one at a time", () => {
    const row = ships.filter(({ place }) => place.row === 0);
    // On the flight's own clock, counted from its first scout's entry.
    const dives = row.map(({ place }) => place.lag + stationDiveTime(place));
    const allIn = row.at(-1)!.place.lag + stationRules.arrive;
    expect(Math.min(...dives)).toBeGreaterThanOrEqual(allIn + stationRules.hold - 1e-9);
    dives.slice(1).forEach((dive, i) => expect(dive - dives[i]).toBeCloseTo(stationRules.between));
    const { place } = row[0];
    expect(scoutPathPlace("station", stationDiveTime(place) - 0.2, place).heading).toBeCloseTo(Math.PI / 2);
  });

  it("dives through where it is aimed and off the foot of the screen", () => {
    const { place } = ships[0];
    const end = scoutPathPlace("station", stationDiveTime(place) + stationRules.dive - 0.01, place, 77);
    expect(Math.abs(end.x - 77)).toBeLessThan(3);
    expect(end.y).toBeGreaterThan(480);
  });
});

describe("the flights", () => {
  it("use every path between the pass script's sets and the reinforcements", () => {
    const all: ScoutFlight[] = [...Object.values(scoutFlights), ...Object.values(reinforcementFlights)].flat();
    const used = new Set<ScoutPath>(all.map(({ path }) => path ?? "cross"));
    expect([...used].sort()).toEqual(["arch", "cross", "loop", "spiral", "station"]);
  });

  it("wear a skin that says how they move", () => {
    expect(scoutSkin()).toBe("scout");
    expect(scoutSkin("loop")).toBe("scout");
    expect(scoutSkin("station")).toBe("scout-diver");
    expect(scoutSkin("spiral")).toBe("scout-ring");
  });
});
