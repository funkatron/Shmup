import { describe, expect, it } from "vitest";
import { keyBelongsToPage, keyboardInput, keyRole } from "./keyboard";

const held = (...codes: string[]) => keyboardInput(new Set(codes));

describe("keyboard play", () => {
  it("steers in eight directions with the arrows or WASD", () => {
    expect(held("ArrowLeft")).toMatchObject({ x: -1, y: 0 });
    expect(held("KeyD", "KeyW")).toMatchObject({ x: 1, y: -1 });
    expect(held("ArrowDown", "KeyA")).toMatchObject({ x: -1, y: 1 });
  });

  it("cancels opposite keys and does not double up two keys for one direction", () => {
    expect(held("ArrowLeft", "ArrowRight")).toMatchObject({ x: 0 });
    expect(held("ArrowUp", "KeyW")).toMatchObject({ y: -1 });
  });

  it("holds the cannon and the missiles separately", () => {
    expect(held()).toEqual({ x: 0, y: 0, cannon: false, missiles: false, slow: false });
    expect(held("KeyZ")).toMatchObject({ cannon: true, missiles: false });
    expect(held("Space", "KeyK")).toMatchObject({ cannon: true, missiles: true });
  });

  it("names the one-press keys and ignores keys the game does not use", () => {
    expect(keyRole("KeyC")).toBe("formation");
    expect(keyRole("Escape")).toBe("pause");
    expect(keyRole("KeyH")).toBe("controls");
    expect(keyRole("KeyQ")).toBeUndefined();
    expect(held("KeyQ", "Tab")).toEqual({ x: 0, y: 0, cannon: false, missiles: false, slow: false });
  });

  it("holds slow with either Shift, beside the other keys", () => {
    expect(held("ShiftLeft", "KeyZ", "ArrowLeft")).toMatchObject({ x: -1, cannon: true, slow: true });
    expect(held("ShiftRight")).toMatchObject({ slow: true });
  });

  it.each([
    ["up", ["ArrowUp", "KeyW"]],
    ["down", ["ArrowDown", "KeyS"]],
    ["left", ["ArrowLeft", "KeyA"]],
    ["right", ["ArrowRight", "KeyD"]],
    ["cannon", ["KeyZ", "KeyJ", "Space"]],
    ["missiles", ["KeyX", "KeyK"]],
    ["formation", ["KeyC", "KeyL"]],
    ["slow", ["ShiftLeft", "ShiftRight"]],
    ["gear", ["KeyE"]],
    ["pause", ["KeyP", "Escape"]],
    ["controls", ["KeyH"]],
  ])("gives %s each of its keys", (action, codes) => {
    expect(codes.map(keyRole)).toEqual(codes.map(() => action));
  });

  it("leaves typing and button presses to the page", () => {
    expect(keyBelongsToPage("INPUT", false, "KeyA")).toBe(true);
    expect(keyBelongsToPage("DIV", true, "KeyA")).toBe(true);
    expect(keyBelongsToPage("BUTTON", false, "Space")).toBe(true);
    expect(keyBelongsToPage("BUTTON", false, "ArrowLeft")).toBe(false);
    expect(keyBelongsToPage("BODY", false, "Space")).toBe(false);
    expect(keyBelongsToPage(undefined, false, "KeyZ")).toBe(false);
  });

  it("leaves every key to an open dialog, so Escape closes it", () => {
    expect(keyBelongsToPage("BODY", false, "Escape", true)).toBe(true);
    expect(keyBelongsToPage("INPUT", false, "ArrowLeft", true)).toBe(true);
  });
});
