import { afterEach, describe, expect, it } from "vitest";
import { fullRoster, quiet } from "./encounters";
import {
  applyPacingValues,
  changedPacingParams,
  defaultPacingValues,
  heavyMayJoin,
  heldRoster,
  mostHeavyTypes,
  rosterHeavies,
  pacingParams,
  pacingRules,
  wardenMayLaunch,
  type HeavyType,
} from "./pacing";
import { pinRules } from "./test-rules";

pinRules();

afterEach(() => applyPacingValues(defaultPacingValues()));

describe("a pass that waits", () => {
  it("sends its script while fewer ships than the limit are flying", () => {
    const light = { ...quiet, scouts: "sweep" as const, strikers: true, raider: true };
    expect(heldRoster(light, 0)).toEqual(light);
    expect(heldRoster(light, pacingRules.crowdLimit - 1)).toEqual(light);
  });

  it("sends nothing new once the limit is reached", () => {
    // Its carrier still comes: a crowded pilot needs the chip most.
    const held = { ...quiet, carrier: true };
    expect(heldRoster(fullRoster, pacingRules.crowdLimit)).toEqual(held);
    expect(heldRoster(fullRoster, pacingRules.crowdLimit + 10)).toEqual(held);
    expect(heldRoster({ ...fullRoster, carrier: false }, pacingRules.crowdLimit)).toEqual(quiet);
  });

  it("lets a full scout pass that was barely touched hold the next pass back", () => {
    expect(pacingRules.crowdLimit).toBeLessThan(20);
    expect(pacingRules.crowdLimit).toBeGreaterThan(6);
  });

  it("follows its Tune slider, which lists a change and resets", () => {
    applyPacingValues({ ...defaultPacingValues(), crowdLimit: 5 });
    expect(heldRoster(fullRoster, 5).raider).toBe(false);
    expect(changedPacingParams({ ...defaultPacingValues(), crowdLimit: 5 }).map((q) => q.key)).toEqual(["crowdLimit"]);
    applyPacingValues(defaultPacingValues());
    expect(heldRoster(fullRoster, 5).strikers).toBe(true);
    expect(changedPacingParams(defaultPacingValues())).toEqual([]);
    expect(pacingParams[0]).toMatchObject({ min: 4, max: 30, step: 1 });
  });
});

// Edward, 2026-12-29: "Let's allow two heavy enemy types at a time. This includes wardens, reapers, stalkers,
// frigates, and raiders."
describe("two heavy types at a time", () => {
  const sky = (...types: HeavyType[]) => new Set(types);

  it("lets a heavy into an empty sky, and beside one other type", () => {
    expect(heavyMayJoin("raider", sky())).toBe(true);
    expect(heavyMayJoin("raider", sky("warden"))).toBe(true);
    expect(mostHeavyTypes).toBe(2);
  });

  it("keeps a third type out, but lets more of a type already there in", () => {
    expect(heavyMayJoin("raider", sky("warden", "frigate"))).toBe(false);
    expect(heavyMayJoin("frigate", sky("warden", "frigate"))).toBe(true);
  });

  it("drops from a pass the heavy types that would be a third, and nothing else", () => {
    expect(heldRoster(fullRoster, 0, sky("warden", "reaper"))).toEqual({
      ...fullRoster,
      stalkers: false,
      frigate: false,
      raider: false,
    });
    // With one type in the sky there is room for one of the script's, the first in its order.
    expect(heldRoster(fullRoster, 0, sky("reaper"))).toEqual({ ...fullRoster, frigate: false, raider: false });
    expect(heldRoster(fullRoster, 0, sky("reaper", "raider"))).toEqual({
      ...fullRoster,
      stalkers: false,
      frigate: false,
    });
    expect(heldRoster({ ...quiet, raider: true, frigate: true }, 0)).toEqual({ ...quiet, raider: true, frigate: true });
  });

  // A top-up must count what the pass is still to send: a frigate arrives four seconds into its pass.
  it("counts the heavy types a pass's roster sends as on their way", () => {
    expect(rosterHeavies(quiet)).toEqual([]);
    expect(rosterHeavies({ ...quiet, scouts: "sweep", strikers: true, carrier: true })).toEqual([]);
    const coming = new Set(rosterHeavies({ ...quiet, stalkers: true, frigate: true }));
    expect([...coming].sort()).toEqual(["frigate", "stalkers"]);
    expect(heavyMayJoin("raider", coming)).toBe(false);
  });

  it("opens a Warden's hangar beside any other heavy, but not while another Warden is out", () => {
    expect(wardenMayLaunch(false)).toBe(true);
    expect(wardenMayLaunch(true)).toBe(false);
  });
});
