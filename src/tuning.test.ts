import { describe, expect, it } from "vitest";
import { defaultJoins, enemyWidths } from "./encounters";
import { defaultTuning, readTuning, tuningLimits, tuningSummary } from "./tuning";

describe("reading saved tuning", () => {
  it("starts from the adopted striker speed, so play and Reset use ×1.35", () => {
    expect(defaultTuning.speeds.striker).toBe(1.35);
    expect(readTuning(null).speeds.striker).toBe(1.35);
    expect(tuningSummary(defaultTuning, "abc1234")).toContain("Changed: none");
    const slower = { ...defaultTuning, speeds: { ...defaultTuning.speeds, striker: 1 } };
    expect(tuningSummary(slower, "abc1234")).toContain("striker speed ×1 (default ×1.35)");
  });

  it("falls back to the defaults when nothing is saved or the text is not JSON", () => {
    expect(readTuning(null)).toEqual(defaultTuning);
    expect(readTuning("not json")).toEqual(defaultTuning);
    expect(readTuning("[1,2]")).toEqual(defaultTuning);
  });

  it("keeps saved values and fills in missing ones", () => {
    const tuning = readTuning(JSON.stringify({ widths: { frigate: 72 }, speeds: { striker: 1.5 } }));
    expect(tuning.widths.frigate).toBe(72);
    expect(tuning.widths.scout).toBe(enemyWidths.scout);
    expect(tuning.speeds.striker).toBe(1.5);
    expect(tuning.speeds.scout).toBe(1);
    expect(tuning.joins).toEqual(defaultJoins);
  });

  it("clamps out-of-range values and ignores ones that are not numbers", () => {
    const tuning = readTuning(
      JSON.stringify({
        widths: { scout: 1000, raider: "big" },
        speeds: { carrier: 0.1 },
        joins: { raider: -3, valleyFull: 99 },
      }),
    );
    expect(tuning.widths.scout).toBe(tuningLimits.width.max);
    expect(tuning.widths.raider).toBe(enemyWidths.raider);
    expect(tuning.speeds.carrier).toBe(tuningLimits.speed.min);
    expect(tuning.joins.raider).toBe(tuningLimits.openingJoin.min);
    expect(tuning.joins.valleyFull).toBe(tuningLimits.valleyJoin.max);
  });

  it("rounds join passes to whole passes", () => {
    expect(readTuning(JSON.stringify({ joins: { carrier: 2.6 } })).joins.carrier).toBe(3);
  });
});

describe("the text to paste in chat", () => {
  it("says when every value is the default", () => {
    expect(tuningSummary(defaultTuning, "abc1234")).toContain("Changed: none");
  });

  it("lists each changed value with its default", () => {
    const tuning = {
      ...defaultTuning,
      widths: { ...defaultTuning.widths, frigate: 80 },
      joins: { ...defaultTuning.joins, raider: 0 },
    };
    const text = tuningSummary(tuning, "abc1234");
    expect(text).toContain("abc1234");
    expect(text).toContain("frigate size 80 (default 72)");
    expect(text).toContain("raider joins pass 0 (default 2)");
    expect(text).not.toContain("scout size");
  });
});
