import { describe, expect, it } from "vitest";
import { expectApart, expectDrawable } from "./line-art.test-help";
import { districtStarts } from "./meridian";
import { stageCard, stageCardOpacity, stageCardTexts } from "./stage-card";

const fresh = { demo: false, fromLink: false };
const words = (flight: Parameters<typeof stageCard>[0]) => {
  const card = stageCard(flight);
  return card && stageCardTexts(card, 1).map(({ text }) => text);
};

describe("the stage card", () => {
  it("names the stage as a flight from the title begins", () => {
    expect(words(fresh)).toEqual(["STAGE 1", "GLASS MERIDIAN"]);
  });

  it("names the district a continued run goes on from", () => {
    expect(words({ ...fresh, continued: "Switchyard" })).toEqual(["STAGE 1", "SWITCHYARD"]);
  });

  it("stays away from the demo and from playtest links, continued or not", () => {
    expect(words({ ...fresh, demo: true })).toBeUndefined();
    expect(words({ ...fresh, fromLink: true })).toBeUndefined();
    expect(words({ ...fresh, fromLink: true, continued: "Switchyard" })).toBeUndefined();
  });

  it("fits for every district", () => {
    for (const continued of [undefined, "Super Warden", ...districtStarts.map(({ name }) => name)]) {
      const texts = stageCardTexts(stageCard({ ...fresh, continued })!, 1);
      expectDrawable(texts);
      expectApart(texts);
    }
  });

  it("holds through the fly-in and fades over its last 0.4 s", () => {
    expect(stageCardOpacity(2.6)).toBe(1);
    expect(stageCardOpacity(0.4)).toBe(1);
    expect(stageCardOpacity(0.2)).toBeCloseTo(0.5);
    expect(stageCardOpacity(0)).toBe(0);
  });
});
