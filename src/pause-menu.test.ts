import { describe, expect, it, vi } from "vitest";
import { expectApart, expectDrawable } from "./line-art.test-help";
import { noPress } from "./menu";
import { PauseMenu } from "./pause-menu";

// The page's sound player reads the address as its module loads.
vi.hoisted(() => vi.stubGlobal("location", { search: "" }));

const everything = { options: true, quit: true };
const confirm = { press: { ...noPress, confirm: true } };
const down = { press: { ...noPress, down: true } };
const back = { press: { ...noPress, back: true } };
const words = (menu: PauseMenu) => menu.picture(undefined, "keys").texts.map(({ text }) => text);

describe("the pause menu", () => {
  it("resumes from its first row, and by going back", () => {
    expect(new PauseMenu(everything).step(confirm)).toBe("resume");
    expect(new PauseMenu(everything).step(back)).toBe("resume");
  });

  it("asks before quitting, with No first", () => {
    const menu = new PauseMenu(everything);
    menu.step(down);
    menu.step(down);
    expect(menu.step(confirm)).toBe("moved");
    expect(words(menu)).toEqual(expect.arrayContaining(["NO", "YES"]));
    expect(menu.step(confirm)).toBe("moved");
    expect(words(menu)).toContain("RESUME");
    // Back on the row it came from, and this time Yes.
    expect(menu.step(confirm)).toBe("moved");
    menu.step(down);
    expect(menu.step(confirm)).toBe("quit");
  });

  it("opens the options and the controls, and comes back a screen at a time", () => {
    const menu = new PauseMenu(everything);
    menu.step(down);
    menu.step(confirm);
    expect(words(menu)).toContain("EFFECTS");
    for (let i = 0; i < 5; i++) menu.step(down);
    menu.step(confirm);
    expect(words(menu)).toContain("MISSILES");
    menu.step(back);
    expect(words(menu)).toContain("EFFECTS");
    menu.step(back);
    expect(words(menu)).toContain("RESUME");
  });

  it("leaves out what a flight cannot offer", () => {
    expect(words(new PauseMenu({ options: true, quit: false }))).not.toContain("QUIT TO TITLE");
    expect(words(new PauseMenu({ options: false, quit: false }))).not.toContain("OPTIONS");
  });

  it("fits on every screen", () => {
    const menu = new PauseMenu(everything);
    const check = () => {
      const { texts } = menu.picture(undefined, "keys");
      expectDrawable(texts);
      expectApart(texts);
    };
    check();
    menu.step(down);
    menu.step(down);
    menu.step(confirm);
    check();
  });
});
