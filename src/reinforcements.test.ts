import { describe, expect, it } from "vitest";
import { twinReaperLead, reaperTime } from "./encounters";
import { routeSeconds, valleyStart } from "./meridian";
import { pacingRules } from "./pacing";
import { hangarTimes } from "./patrol-hangar";
import { mayReinforce, Reinforcements } from "./reinforcements";

const frame = 1 / 60;
const course = { bend: 1, arcs: 1, depth: -20 };
const rules = { ...pacingRules, quietSeconds: 1 };

/** Steps for `seconds` with `ships` on screen and returns the clocks of the steps that sent a flight. */
function fly(force: Reinforcements, seconds: number, ships: number, allowed = true) {
  const sent = [];
  for (let i = 0; i < Math.round(seconds / frame); i++) {
    const clock = force.step(frame, ships, allowed, course, rules);
    if (clock.newWave) sent.push(clock);
  }
  return sent;
}

describe("reinforcements", () => {
  it("send a flight once the sky has been empty for the set time", () => {
    const force = new Reinforcements();
    expect(fly(force, 0.9, 0)).toHaveLength(0);
    expect(fly(force, 0.2, 0)).toHaveLength(1);
  });

  it("send nothing while there is anything to shoot at, and count afresh after it", () => {
    const force = new Reinforcements();
    expect(fly(force, 30, 1)).toHaveLength(0);
    fly(force, 0.8, 0);
    fly(force, frame, 1);
    expect(fly(force, 0.8, 0)).toHaveLength(0);
  });

  it("wait while they are not allowed, then go at once", () => {
    const force = new Reinforcements();
    expect(fly(force, 5, 0, false)).toHaveLength(0);
    expect(fly(force, 2 * frame, 0)).toHaveLength(1);
  });

  it("run the flight's own clock from its start", () => {
    const force = new Reinforcements();
    expect(fly(force, 1.02, 0)[0]).toMatchObject({ waveTime: 0 });
    const clock = force.step(0.5, 1, true, course, rules);
    expect(clock.newWave).toBe(false);
    expect(clock.waveTime).toBeGreaterThanOrEqual(0.5);
    expect(clock.lastWaveTime).toBeCloseTo(clock.waveTime - 0.5);
  });

  it("keep the course they set out on when the route moves to another section", () => {
    const force = new Reinforcements();
    fly(force, 1.02, 0);
    const next = { bend: -1, arcs: 2, depth: -50 };
    expect(force.step(frame, 1, true, next, rules).course).toEqual(course);
  });

  it("never send the same flight twice running, and change sides", () => {
    const sent = fly(new Reinforcements(), 8, 0);
    expect(sent.length).toBeGreaterThanOrEqual(6);
    sent.slice(1).forEach((clock, i) => expect(clock.roster).not.toBe(sent[i].roster));
    expect(new Set(sent.map((clock) => clock.mirrored)).size).toBe(2);
  });

  it("start a new flight afresh", () => {
    const force = new Reinforcements();
    fly(force, 0.9, 0);
    force.reset();
    expect(fly(force, 0.5, 0)).toHaveLength(0);
  });
});

describe("when reinforcements may come", () => {
  it("is at any time in an ordinary pass", () => {
    for (const elapsed of [1, 25, 135]) expect(mayReinforce(elapsed, false)).toBe(true);
  });

  it("is not during a patrol Warden's entrance, but is once it is out", () => {
    expect(mayReinforce(120, true)).toBe(false);
    expect(mayReinforce(120 + hangarTimes.launch, true)).toBe(false);
    expect(mayReinforce(127, true)).toBe(true);
  });

  it("is not in the valley's descent, nor as a Reaper arrives", () => {
    expect(mayReinforce(valleyStart + 5, false)).toBe(false);
    expect(mayReinforce(reaperTime() + 1, false)).toBe(false);
    expect(mayReinforce(reaperTime() + 5, false)).toBe(true);
    expect(mayReinforce(routeSeconds - twinReaperLead, false)).toBe(false);
  });

  it("is not in the last seconds before the Super Warden", () => {
    expect(mayReinforce(routeSeconds - 4, false)).toBe(false);
  });
});
