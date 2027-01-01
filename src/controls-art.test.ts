import { describe, expect, it } from "vitest";
import { padLayout } from "./actions";
import { controlsArt, controlsPicture, type ControlsKind } from "./controls-art";
import { expectApart, expectDrawable } from "./line-art.test-help";

const lite2 = "Pro Controller Extended Gamepad";
const sn30Mac = "8Bitdo SN30 Pro (Vendor: 2dc8 Product: 6101)";
const unknownPad = "Some Other Gamepad";
const pads = [lite2, sn30Mac, unknownPad];
const kinds: ControlsKind[] = ["pad", "keys", "touch"];

/** The letter on the button whose line ends at `label`. */
function buttonOf(id: string, label: string) {
  const { buttons } = controlsArt(id, "pad");
  return buttons.find((button) => button.label === label)!;
}

describe("the controller's drawing", () => {
  it("covers all three ways controllers number their buttons", () => {
    expect(new Set(pads.map(padLayout)).size).toBe(3);
  });

  it("puts each weapon on the button that fires it", () => {
    for (const id of pads) {
      const { buttons } = controlsArt(id, "pad");
      const faces = buttons.filter(({ face }) => face);
      const by = (way: (a: { x: number; y: number }, b: { x: number; y: number }) => number) =>
        [...faces].sort(way)[0].label;
      expect(by((a, b) => b.y - a.y)).toBe("CANNON");
      expect(by((a, b) => a.y - b.y)).toBe("FORMATION");
      expect(by((a, b) => a.x - b.x)).toBe("MISSILES");
      expect(by((a, b) => b.x - a.x)).toBe("BOMB");
    }
  });

  it("shows the letters printed on Edward's controllers, and none on one it does not know", () => {
    for (const id of [lite2, sn30Mac]) {
      expect(buttonOf(id, "CANNON").letter).toBe("B");
      expect(buttonOf(id, "BOMB").letter).toBe("A");
      expect(buttonOf(id, "MISSILES").letter).toBe("Y");
      expect(buttonOf(id, "FORMATION").letter).toBe("X");
    }
    expect(buttonOf(unknownPad, "CANNON").letter).toBeUndefined();
  });
});

describe("the controls screen", () => {
  it("fits, whatever is played with", () => {
    for (const kind of kinds)
      for (const id of kind === "pad" ? pads : [undefined]) {
        const { texts } = controlsPicture({ id, kind, soundLocked: true });
        expectDrawable(texts);
        expectApart(texts);
      }
  });

  it("lists every key that plays, by the name on it", () => {
    const words = controlsArt(undefined, "keys").texts.flatMap(({ text }) => text.split(" "));
    for (const key of ["ARROWS", "W", "A", "S", "D", "SPACE", "Z", "J", "X", "K", "C", "L", "B", "E", "P", "ESC"])
      expect(words).toContain(key);
  });
});
