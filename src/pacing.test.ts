import { afterEach, describe, expect, it } from "vitest";
import { fullRoster, quiet, reaperTime } from "./encounters";
import { valleyEnd } from "./meridian";
import { hangarTimes } from "./patrol-hangar";
import {
  applyPacingValues,
  changedPacingParams,
  defaultPacingValues,
  heldRoster,
  overlapDistrict,
  pacingParams,
  pacingRules,
  reaperHasItsMoment,
  wardenMayLaunch,
} from "./pacing";

afterEach(() => applyPacingValues(defaultPacingValues()));

describe("a pass that waits", () => {
  it("sends its script while fewer ships than the limit are flying", () => {
    expect(heldRoster(fullRoster, 0)).toBe(fullRoster);
    expect(heldRoster(fullRoster, pacingRules.crowdLimit - 1)).toBe(fullRoster);
  });

  it("sends nothing new once the limit is reached", () => {
    expect(heldRoster(fullRoster, pacingRules.crowdLimit)).toEqual(quiet);
    expect(heldRoster(fullRoster, pacingRules.crowdLimit + 10)).toEqual(quiet);
  });

  it("lets a full scout pass that was barely touched hold the next pass back", () => {
    expect(pacingRules.crowdLimit).toBeLessThan(20);
    expect(pacingRules.crowdLimit).toBeGreaterThan(6);
  });

  it("follows its Tune slider, which lists a change and resets", () => {
    applyPacingValues({ ...defaultPacingValues(), crowdLimit: 5 });
    expect(heldRoster(fullRoster, 5)).toEqual(quiet);
    expect(changedPacingParams({ ...defaultPacingValues(), crowdLimit: 5 }).map((q) => q.key)).toEqual(["crowdLimit"]);
    applyPacingValues(defaultPacingValues());
    expect(heldRoster(fullRoster, 5)).toBe(fullRoster);
    expect(changedPacingParams(defaultPacingValues())).toEqual([]);
    expect(pacingParams[0]).toMatchObject({ min: 4, max: 30, step: 1 });
  });
});

describe("one heavy at a time", () => {
  it("opens a hangar onto an empty sky", () => {
    expect(wardenMayLaunch(false, false, "yard")).toBe(true);
  });

  it("keeps it shut while another Warden is out, in every district", () => {
    for (const district of ["yard", "reactor", overlapDistrict])
      expect(wardenMayLaunch(true, false, district)).toBe(false);
  });

  it("keeps it shut during a Reaper's moment", () => {
    expect(wardenMayLaunch(false, true, "reactor")).toBe(false);
  });

  // A Reaper never leaves, so one the pilot only dodges must not keep every later hangar shut.
  it("gives a Reaper its moment for a limited time after it arrives", () => {
    expect(reaperHasItsMoment(0)).toBe(true);
    expect(reaperHasItsMoment(pacingRules.heavyMomentSeconds - 0.1)).toBe(true);
    expect(reaperHasItsMoment(pacingRules.heavyMomentSeconds)).toBe(false);
    expect(reaperHasItsMoment(-1)).toBe(false);
  });

  it("is over for the valley's Reaper well before Arc Reactor's first Warden", () => {
    const hangarOpens = valleyEnd + hangarTimes.open;
    expect(reaperHasItsMoment(hangarOpens - reaperTime())).toBe(false);
  });

  // Edward, 2026-12-28, on Crown Gate's last Warden and the two Reapers: "Let them overlap here."
  it("lets a Warden out beside a Reaper in the finale only", () => {
    expect(wardenMayLaunch(false, true, overlapDistrict)).toBe(true);
    expect(overlapDistrict).toBe("crown");
  });
});
