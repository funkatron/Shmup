import { describe, expect, it } from "vitest";
import { flyAgainHref } from "./fly-again";

describe("flyAgainHref", () => {
  it("leads back to the game's own page", () => {
    expect(flyAgainHref("")).toBe("./");
  });

  it("keeps the playtest settings the flight was opened with", () => {
    expect(flyAgainHref("?loadout=max&encounter=yard")).toBe("./?loadout=max&encounter=yard");
  });
});
