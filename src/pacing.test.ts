import { afterEach, describe, expect, it } from "vitest";
import { fullRoster, quiet } from "./encounters";
import {
  applyPacingValues,
  changedPacingParams,
  defaultPacingValues,
  heldRoster,
  overlapDistrict,
  pacingParams,
  pacingRules,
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
    applyPacingValues({ crowdLimit: 5 });
    expect(heldRoster(fullRoster, 5)).toEqual(quiet);
    expect(changedPacingParams({ crowdLimit: 5 }).map((q) => q.key)).toEqual(["crowdLimit"]);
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

  it("keeps it shut while a Reaper flies", () => {
    expect(wardenMayLaunch(false, true, "reactor")).toBe(false);
  });

  // Edward, 2026-12-28, on Crown Gate's last Warden and the two Reapers: "Let them overlap here."
  it("lets a Warden out beside a Reaper in the finale only", () => {
    expect(wardenMayLaunch(false, true, overlapDistrict)).toBe(true);
    expect(overlapDistrict).toBe("crown");
  });
});
