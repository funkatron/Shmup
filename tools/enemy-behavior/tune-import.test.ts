import { describe, expect, it } from "vitest";
import { defaultTuning, tuningSummary, type Tuning } from "../../src/tuning";
import { parseTuneSummary } from "./tune-import";

const withChanges = (change: (tuning: Tuning) => void): string => {
  const tuning: Tuning = structuredClone(defaultTuning);
  change(tuning);
  return tuningSummary(tuning, "abc1234");
};

describe("reading a Tune panel copy", () => {
  it("reads back the enemy behavior values the game's Tune panel copied", () => {
    const text = withChanges((tuning) => {
      tuning.enemies.reaper.top = 90;
      tuning.enemies.bastion.fanSpread = 12;
      tuning.enemies.boss.hp = 1200;
    });
    expect(parseTuneSummary(text).values).toEqual(
      expect.arrayContaining([
        { enemy: "reaper", key: "top", value: 90 },
        { enemy: "bastion", key: "fanSpread", value: 12 },
        { enemy: "boss", key: "hp", value: 1200 },
      ]),
    );
  });

  it("reads the ground enemies' values", () => {
    const text = withChanges((tuning) => {
      tuning.enemies.flak.shotSpeed = 260;
      tuning.enemies.sam.missiles = 4;
      tuning.enemies.trainEngine.driving = 20;
    });
    expect(parseTuneSummary(text)).toMatchObject({
      values: [
        { enemy: "flak", key: "shotSpeed", value: 260 },
        { enemy: "sam", key: "missiles", value: 4 },
        { enemy: "trainEngine", key: "driving", value: 20 },
      ],
      unmatched: [],
    });
  });

  it("reads enemy sizes and speeds", () => {
    const text = withChanges((tuning) => {
      tuning.widths.frigate = 100;
      tuning.speeds.scout = 1.25;
    });
    expect(parseTuneSummary(text).values).toEqual([
      { enemy: "frigate", key: "width", value: 100 },
      { enemy: "scout", key: "speed", value: 1.25 },
    ]);
  });

  it("counts fighter and weapon lines as other tools' values", () => {
    const text = withChanges((tuning) => {
      tuning.loadout.cannon = 4;
      tuning.invulnerable = true;
    });
    expect(parseTuneSummary(text)).toEqual({ values: [], unmatched: [], otherTools: 2 });
  });

  it("lists an enemy line whose slider it does not know, such as one renamed since that build", () => {
    const result = parseTuneSummary("Changed:\n- Frigate: Patrol height: 145 px (default 75 px)");
    expect(result.values).toEqual([]);
    expect(result.unmatched).toEqual(["Frigate: Patrol height: 145 px (default 75 px)"]);
  });

  it("reads nothing from text that is not a Tune copy", () => {
    expect(parseTuneSummary("")).toEqual({ values: [], unmatched: [], otherTools: 0 });
  });
});
