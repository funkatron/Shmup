import { describe, expect, it } from "vitest";
import { opensOnLoad, settledTuneUrl, tuneOpenUrl } from "./tune-panel";

const tuneMode = (href: string) => new URL(href).searchParams.has("tune");

describe("Tune button addresses", () => {
  it("reloads into tune mode with the panel open, keeping the other parameters", () => {
    const href = tuneOpenUrl("https://example.test/Shmup/?backgrounds=new&loadout=max#top");
    const params = new URL(href).searchParams;
    expect(tuneMode(href)).toBe(true);
    expect(opensOnLoad(href)).toBe(true);
    expect(params.get("backgrounds")).toBe("new");
    expect(params.get("loadout")).toBe("max");
    expect(new URL(href).pathname).toBe("/Shmup/");
  });

  it("works from a plain address", () => {
    expect(opensOnLoad(tuneOpenUrl("https://example.test/Shmup/"))).toBe(true);
  });

  it("does not open the panel for a plain ?tune link", () => {
    expect(opensOnLoad("https://example.test/Shmup/?tune")).toBe(false);
    expect(opensOnLoad("https://example.test/Shmup/")).toBe(false);
  });

  it("settles to tune mode that stays closed on reload", () => {
    const settled = settledTuneUrl("https://example.test/Shmup/?tune=open&loadout=max");
    expect(tuneMode(settled)).toBe(true);
    expect(opensOnLoad(settled)).toBe(false);
    expect(new URL(settled).searchParams.get("loadout")).toBe("max");
  });
});
