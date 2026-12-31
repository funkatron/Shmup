import { describe, expect, it } from "vitest";
import { HeldKeys } from "./held-keys";

describe("HeldKeys", () => {
  it("holds a key from when it goes down until it comes up", () => {
    const keys = new HeldKeys();
    keys.down("Enter");
    expect(keys.codes().has("Enter")).toBe(true);
    keys.endFrame();
    expect(keys.codes().has("Enter")).toBe(true);
    keys.up("Enter");
    keys.endFrame();
    expect(keys.codes().has("Enter")).toBe(false);
  });

  it("still shows a key that went down and up between two frames, for one frame", () => {
    const keys = new HeldKeys();
    keys.down("Enter");
    keys.up("Enter");
    expect(keys.codes().has("Enter")).toBe(true);
    keys.endFrame();
    expect(keys.codes().has("Enter")).toBe(false);
  });

  it("lets go of everything at once", () => {
    const keys = new HeldKeys();
    keys.down("KeyZ");
    keys.down("ArrowUp");
    keys.clear();
    expect(keys.codes().size).toBe(0);
  });
});
