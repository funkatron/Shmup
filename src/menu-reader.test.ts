import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { noPress } from "./menu";
import { MenuReader } from "./menu-reader";

/** The browser's side: a page with no dialog and nothing focused, and keys sent to its window. */
const page = Object.assign(new EventTarget(), { matchMedia: () => ({ matches: false }) });
let listening: AbortController;
let reader: MenuReader;

function send(type: "keydown" | "keyup", code: string, key: string, more: Partial<KeyboardEvent> = {}) {
  const event = Object.assign(new Event(type, { cancelable: true }), { code, key, repeat: false, ...more });
  page.dispatchEvent(event);
  return event;
}
/** A key pressed, read for one frame and let go. */
function tapKey(code: string, key: string, more: Partial<KeyboardEvent> = {}) {
  send("keydown", code, key, more);
  const read = reader.read(null, 1 / 60);
  send("keyup", code, key);
  reader.read(null, 1 / 60);
  return read;
}

beforeEach(() => {
  vi.stubGlobal("window", page);
  vi.stubGlobal("document", { querySelector: () => null });
  vi.stubGlobal("HTMLElement", class {});
  listening = new AbortController();
  reader = new MenuReader();
  reader.listen(new EventTarget() as HTMLCanvasElement, listening.signal);
  reader.read(null, 1 / 60);
});
afterEach(() => {
  listening.abort();
  vi.unstubAllGlobals();
});

describe("a menu's keys", () => {
  it("move by W and choose by Z, and type nothing", () => {
    expect(tapKey("KeyW", "w")).toEqual({ press: { ...noPress, up: true }, tap: undefined, typed: [] });
    expect(tapKey("KeyZ", "z")).toEqual({ press: { ...noPress, confirm: true }, tap: undefined, typed: [] });
  });
});

describe("a screen that is typed on", () => {
  beforeEach(() => {
    reader.typing = true;
    reader.open();
    reader.read(null, 1 / 60);
  });

  it.each([
    ["KeyW", "w"],
    ["KeyA", "a"],
    ["KeyZ", "Z"],
    ["Space", " "],
  ])("has %s as what it types, and as nothing else", (code, key) => {
    expect(tapKey(code, key)).toEqual({ press: noPress, tap: undefined, typed: [key] });
  });

  it("still moves by the arrows, chooses by Enter and goes back by Backspace, and types none of them", () => {
    expect(tapKey("ArrowUp", "ArrowUp")).toMatchObject({ press: { ...noPress, up: true }, typed: [] });
    expect(tapKey("Enter", "Enter")).toMatchObject({ press: { ...noPress, confirm: true }, typed: [] });
    expect(tapKey("Backspace", "Backspace")).toMatchObject({ press: { ...noPress, back: true }, typed: [] });
  });

  it("keeps every letter typed between two frames, in order", () => {
    for (const key of ["e", "d", "f"]) send("keydown", `Key${key.toUpperCase()}`, key);
    expect(reader.read(null, 1 / 60).typed).toEqual(["e", "d", "f"]);
    expect(reader.read(null, 1 / 60).typed).toEqual([]);
  });

  it("types nothing for a key held since before, or with Cmd", () => {
    expect(tapKey("KeyE", "e", { repeat: true }).typed).toEqual([]);
    expect(tapKey("KeyR", "r", { metaKey: true }).typed).toEqual([]);
  });

  it("forgets what was typed before it opened", () => {
    send("keydown", "KeyE", "e");
    reader.open();
    expect(reader.read(null, 1 / 60).typed).toEqual([]);
  });

  it("keeps the arrows and Space from scrolling the page", () => {
    expect(send("keydown", "ArrowDown", "ArrowDown").defaultPrevented).toBe(true);
    expect(send("keydown", "Space", " ").defaultPrevented).toBe(true);
  });
});
