import { describe, expect, it } from "vitest";
import { carrierEntryX, carrierParams, carrierRules, carrierRulesFrom, carrierX } from "./carrier";
import { enemyWidths } from "./encounters";
import { sliderDefaults } from "./slider-param";

// The game's crossing before it moved here (build d6daa8d), kept verbatim to prove nothing changed.
const oldEntryX = 360 + enemyWidths.carrier / 2 + 2;
const oldCarrierX = (speed: number, time: number) => oldEntryX - 76 * speed * time;

describe("carrier", () => {
  it("crosses on the same line as before at every speed", () => {
    for (const speed of [0.5, 0.75, 1, 1.35, 2.5])
      for (let time = 0; time <= 12; time += 0.05)
        expect(carrierX(time * speed, enemyWidths.carrier)).toBeCloseTo(oldCarrierX(speed, time), 9);
  });

  it("starts fully past the right edge whatever its size", () => {
    for (const width of [12, 72, 96]) expect(carrierEntryX(width) - width / 2).toBeGreaterThan(360);
  });

  it("keeps the game's numbers", () => {
    expect(carrierRules).toEqual({ hp: 1, rate: 76, height: 180 });
  });

  it("rebuilds the game's rules from the slider defaults", () => {
    expect(carrierRulesFrom(sliderDefaults(carrierParams))).toEqual(carrierRules);
  });
});
