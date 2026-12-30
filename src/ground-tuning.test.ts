import { afterEach, describe, expect, it } from "vitest";
import { applyGroundValues, groundKindOf, groundTuneIds, groundTuneNames, groundTuneParams } from "./ground-tuning";
import { groundKinds } from "./ground-kinds";
import { groundDrive } from "./ground-script";
import { samMissile, samRules } from "./sam";
import { sliderDefaults } from "./slider-param";
import { applyEnemyValues } from "./enemy-tuning";
import { defaultTuning, readTuning, tuningSummary } from "./tuning";

const shipped = structuredClone({ groundKinds, groundDrive, samRules, samMissile });
const game = () => structuredClone({ groundKinds, groundDrive, samRules, samMissile });
const reset = () => groundTuneIds.forEach((id) => applyGroundValues(id, sliderDefaults(groundTuneParams[id])));

describe("tuning the ground enemies", () => {
  afterEach(reset);

  it("changes nothing in the game at the sliders' own values", () => {
    reset();
    const now = game();
    // The missile's turn is set in whole degrees.
    expect(now.samMissile.course.seek.turn).toBeCloseTo(shipped.samMissile.course.seek.turn, 6);
    now.samMissile.course.seek.turn = shipped.samMissile.course.seek.turn;
    expect(now).toEqual(shipped);
  });

  it("has a slider range that holds every value of the game's", () => {
    for (const id of groundTuneIds)
      for (const q of groundTuneParams[id]) {
        expect(q.def, `${id} ${q.key}`).toBeGreaterThanOrEqual(q.min);
        expect(q.def, `${id} ${q.key}`).toBeLessThanOrEqual(q.max);
      }
  });

  it("tunes every slider of every kind without touching the other kinds", () => {
    for (const id of groundTuneIds)
      for (const q of groundTuneParams[id]) {
        reset();
        const before = game();
        applyGroundValues(id, { ...sliderDefaults(groundTuneParams[id]), [q.key]: q.def === q.max ? q.min : q.max });
        const after = game();
        expect(after, `${id} ${q.key}`).not.toEqual(before);
        for (const other of groundTuneIds)
          if (other !== id)
            expect(after.groundKinds[groundKindOf[other]], `${id} ${q.key} on ${other}`).toEqual(
              before.groundKinds[groundKindOf[other]],
            );
      }
  });

  it("drives the whole train at the engine's speed", () => {
    applyGroundValues("trainEngine", { ...sliderDefaults(groundTuneParams.trainEngine), driving: 30 });
    expect([groundDrive.engine, groundDrive.guns, groundDrive.cannon]).toEqual([30, 30, 30]);
  });

  it("saves, applies and copies out a changed value", () => {
    const tuning = structuredClone(defaultTuning);
    tuning.enemies.tank.shotSpeed = 300;
    const read = readTuning(JSON.stringify(tuning));
    expect(read.enemies.tank.shotSpeed).toBe(300);
    applyEnemyValues(read.enemies);
    expect(groundKinds.tank.gun?.rules.shotSpeed).toBe(300);
    applyEnemyValues(defaultTuning.enemies);
    expect(tuningSummary(read, "abc")).toContain(`- ${groundTuneNames.tank}: Shot speed: 300 px/s (default 170 px/s)`);
  });
});
