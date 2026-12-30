import { describe, expect, it } from "vitest";
import { reaperRules } from "./reaper";
import { firstPassWith, flightSetSeconds, twinReaperLead, reaperTime } from "./encounters";
import { passSeconds, routeSeconds, valleyStart } from "./meridian";
import { pacingRules } from "./pacing";
import { hangarTimes } from "./patrol-hangar";
import {
  flightSeconds,
  mayReinforce,
  reinforcementFlights,
  Reinforcements,
  reinforcementSets,
  reserveMet,
  reserveTurns,
  thinSkyAt,
  type ReinforcementSet,
  type ReserveCall,
  type ReserveType,
} from "./reinforcements";

const frame = 1 / 60;
const course = { bend: 1, arcs: 1, depth: -20 };
const rules = { ...pacingRules, thinSky: 3, thinSeconds: 1 };

/** Steps for `seconds` with `ships` on screen and returns the clocks that began a flight. */
function fly(force: Reinforcements, seconds: number, ships: number, allowed = true) {
  const sent = [];
  for (let i = 0; i < Math.round(seconds / frame); i++)
    sent.push(...force.step(frame, ships, allowed, course, rules).clocks.filter((clock) => clock.newWave));
  return sent;
}

/** Steps a thin sky through `turns` for `seconds` and returns what was sent, in order. */
function calls(turns: readonly ReserveCall[], seconds: number, ready: (type: ReserveType) => boolean = () => true) {
  const force = new Reinforcements();
  const sent: ReserveCall[] = [];
  for (let i = 0; i < Math.round(seconds / frame); i++) {
    const step = force.step(frame, 0, true, course, rules, turns, ready);
    if (step.sent) sent.push(step.sent);
  }
  return sent;
}

describe("reinforcements", () => {
  it("send a flight once the sky has been thin for the set time", () => {
    const force = new Reinforcements();
    expect(fly(force, 0.9, rules.thinSky - 1)).toHaveLength(0);
    expect(fly(force, 0.2, rules.thinSky - 1)).toHaveLength(1);
  });

  it("send nothing while there is plenty to shoot at, and count afresh after it", () => {
    const force = new Reinforcements();
    expect(fly(force, 30, rules.thinSky)).toHaveLength(0);
    fly(force, 0.8, 0);
    fly(force, frame, rules.thinSky);
    expect(fly(force, 0.8, 0)).toHaveLength(0);
  });

  it("wait while they are not allowed, then go at once", () => {
    const force = new Reinforcements();
    expect(fly(force, 5, 0, false)).toHaveLength(0);
    expect(fly(force, 2 * frame, 0)).toHaveLength(1);
  });

  it("run each flight's own clock from its start, and leave the others' alone", () => {
    const force = new Reinforcements();
    const [first] = fly(force, 1.02, 0);
    expect(first.waveTime).toBe(0);
    const [second] = fly(force, 1.02, 0);
    expect(second.roster).not.toBe(first.roster);
    const { clocks } = force.step(0.5, rules.thinSky, true, course, rules);
    const of = (roster: string) => clocks.find((clock) => clock.roster === roster)!;
    expect(of(first.roster).waveTime - of(second.roster).waveTime).toBeCloseTo(1, 1);
    expect(of(first.roster).lastWaveTime).toBeCloseTo(of(first.roster).waveTime - 0.5);
  });

  it("keep the course they set out on when the route moves to another section", () => {
    const force = new Reinforcements();
    const [{ roster }] = fly(force, 1.02, 0);
    const next = { bend: -1, arcs: 2, depth: -50 };
    const { clocks } = force.step(frame, rules.thinSky, true, next, rules);
    expect(clocks.find((clock) => clock.roster === roster)!.course).toEqual(course);
  });

  it("never take back a scout flight that is still in the air, however thin the sky", () => {
    const force = new Reinforcements();
    const began = new Map<ReinforcementSet, number>();
    for (let i = 0; i < 60 / frame; i++)
      for (const clock of force.step(frame, 0, true, course, { ...rules, thinSeconds: 0.1 }).clocks) {
        if (!clock.newWave) continue;
        expect(i * frame - (began.get(clock.roster) ?? -Infinity)).toBeGreaterThanOrEqual(
          flightSeconds(clock.roster) - frame,
        );
        began.set(clock.roster, i * frame);
      }
    expect(began.size).toBe(reinforcementSets.length);
  });

  it("allow each scout flight the time its own path takes, and no flight more than twelve seconds", () => {
    for (const set of reinforcementSets) {
      expect(flightSeconds(set)).toBeGreaterThan(flightSetSeconds(reinforcementFlights[set]));
      expect(flightSeconds(set)).toBeLessThan(12);
    }
    expect(flightSeconds("station")).toBeGreaterThan(flightSeconds("file"));
  });

  it("come from the other side every other time", () => {
    const sent = fly(new Reinforcements(), 20, 0);
    expect(new Set(sent.map((clock) => clock.mirrored)).size).toBe(2);
  });

  it("start a new flight afresh", () => {
    const force = new Reinforcements();
    fly(force, 0.9, 0);
    force.reset();
    expect(fly(force, 0.5, 0)).toHaveLength(0);
  });
});

// Edward, 2026-12-29: "I killed 1000 scouts and less than 10 of other enemy types. We need much more diversity".
describe("what is sent into a thin sky", () => {
  it("goes through the district's turns in order", () => {
    expect(calls(["raider", "file", "strikers"], 3.2)).toEqual(["raider", "file", "strikers"]);
  });

  it("passes over whatever is not ready, and comes back to it", () => {
    let raiders = false;
    const sent = calls(["raider", "file", "strikers"], 2.1, (type) => type !== "raider" || raiders);
    expect(sent).toEqual(["file", "strikers"]);
    raiders = true;
    expect(calls(["raider", "file"], 1.1, () => raiders)).toEqual(["raider"]);
  });

  it("sends nothing when nothing is ready", () => {
    expect(calls(["raider", "frigate"], 5, () => false)).toEqual([]);
  });

  it("is scouts in no more than half of any district's turns, and every district has three other types", () => {
    for (const turns of Object.values(reserveTurns)) {
      const scouts = turns.filter((call) => call in reinforcementFlights);
      // The opening district keeps the most: half.
      expect(scouts.length).toBeLessThanOrEqual(turns.length / 2);
      expect(new Set(turns.filter((call) => !(call in reinforcementFlights))).size).toBeGreaterThanOrEqual(3);
      turns.slice(1).forEach((call, i) => expect(call).not.toBe(turns[i]));
    }
    expect(reserveTurns.port).not.toContain("stalkers");
  });

  it("is not a type the pilot has yet to meet in the script", () => {
    const first = firstPassWith("raider");
    expect(reserveMet("raider", first * passSeconds + 9.9)).toBe(false);
    expect(reserveMet("raider", (first + 1) * passSeconds)).toBe(true);
    expect(reserveMet("stalkers", valleyStart)).toBe(false);
  });
});

describe("how many ships are enough", () => {
  it("is fewer in the opening district than after it, and never none", () => {
    expect(thinSkyAt(30)).toBeLessThan(thinSkyAt(130));
    expect(thinSkyAt(130)).toBe(pacingRules.thinSky);
    expect(thinSkyAt(30, { ...pacingRules, thinSky: 1 })).toBe(1);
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
    // It slides in cloaked for four seconds; the sky stays clear until it has shown itself and struck.
    expect(mayReinforce(reaperTime() + reaperRules.cloak + 1, false)).toBe(false);
    expect(mayReinforce(reaperTime() + reaperRules.cloak + 2.1, false)).toBe(true);
    expect(mayReinforce(routeSeconds - twinReaperLead, false)).toBe(false);
  });

  it("is not in the last seconds before the Super Warden", () => {
    expect(mayReinforce(routeSeconds - 4, false)).toBe(false);
  });
});
