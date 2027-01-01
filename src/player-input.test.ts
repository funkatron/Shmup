import { describe, expect, it } from "vitest";
import { bindDeckTap, PlayerInput, type DeckButton, type InputHooks } from "./player-input";

// The page is faked at its boundary: Node's EventTarget stands in for elements, window and document.
type Fields = Record<string, unknown>;
const send = (target: EventTarget, type: string, fields: Fields = {}) => {
  const event = Object.assign(new Event(type, { cancelable: true }), fields);
  target.dispatchEvent(event);
  return event;
};
const press = (pointerId: number, clientX = 0, clientY = 0) => ({ pointerId, clientX, clientY, button: 0 });

function deckButton(id: string, rect = { left: 0, top: 0, width: 100, height: 100 }) {
  const classes = new Set<string>();
  const captured: number[] = [];
  const button = Object.assign(new EventTarget(), {
    id,
    classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name) },
    getBoundingClientRect: () => rect,
    setPointerCapture: (pointerId: number) => captured.push(pointerId),
  }) satisfies DeckButton;
  return { button, classes, captured };
}

function setup(overrides: Partial<InputHooks> = {}) {
  const calls = { pause: 0, pauseUp: 0, pauseOff: 0, formation: 0, gear: 0, bomb: 0, controls: 0 };
  const state = { paused: false, demo: false, cleared: false };
  const input = new PlayerInput({
    paused: () => state.paused,
    demo: () => state.demo,
    cleared: () => state.cleared,
    pageOwnsKey: () => false,
    pausePress: () => calls.pause++,
    pauseRelease: () => calls.pauseUp++,
    pauseCancel: () => calls.pauseOff++,
    cycleFormation: () => calls.formation++,
    cycleGear: () => calls.gear++,
    fireBomb: () => calls.bomb++,
    toggleControls: () => calls.controls++,
    ...overrides,
  });
  const listeners = new AbortController();
  const window = new EventTarget();
  const page = Object.assign(new EventTarget(), { hidden: false });
  input.bindKeyboard(window, page, listeners.signal);
  return { input, calls, state, window, page, listeners };
}

describe("a deck button that is tapped", () => {
  const tapped = () => {
    const button = new EventTarget();
    let taps = 0;
    bindDeckTap(button, () => taps++, new AbortController().signal);
    return { button, taps: () => taps };
  };

  it("acts as a finger lands, and not again for the click that may follow", () => {
    const { button, taps } = tapped();
    send(button, "pointerdown", { button: 0 });
    expect(taps()).toBe(1);
    send(button, "click", { detail: 1 });
    expect(taps()).toBe(1);
  });

  it("acts for the keyboard, whose click has no pointer behind it", () => {
    const { button, taps } = tapped();
    send(button, "click", { detail: 0 });
    expect(taps()).toBe(1);
  });

  it("ignores the other mouse buttons", () => {
    const { button, taps } = tapped();
    send(button, "pointerdown", { button: 2 });
    expect(taps()).toBe(0);
  });
});

describe("steer pad", () => {
  it("steers toward the finger and stops when it lifts", () => {
    const { input, listeners } = setup();
    const { button, classes, captured } = deckButton("steer");
    input.bindDeckButton(button, listeners.signal);
    send(button, "pointerdown", press(4, 95, 50));
    expect(input.touch).toEqual({ x: 1, y: 0 });
    expect(classes.has("active")).toBe(true);
    expect(captured).toEqual([4]);
    send(button, "pointermove", press(4, 50, 5));
    expect(input.touch).toEqual({ x: 0, y: -1 });
    send(button, "pointerup", press(4));
    expect(input.touch).toEqual({ x: 0, y: 0 });
    expect(classes.has("active")).toBe(false);
  });

  it("ignores a second finger and other pointers' moves", () => {
    const { input, listeners } = setup();
    const { button } = deckButton("steer");
    input.bindDeckButton(button, listeners.signal);
    send(button, "pointerdown", press(1, 95, 50));
    send(button, "pointerdown", press(2, 5, 50));
    send(button, "pointermove", press(2, 50, 95));
    expect(input.touch).toEqual({ x: 1, y: 0 });
    send(button, "pointerup", press(2));
    expect(input.touchFiring("steer")).toBe(true);
  });

  it("does not take presses while paused, in the demo, or from a secondary button", () => {
    const { input, state, listeners } = setup();
    const { button } = deckButton("cannon-trigger");
    input.bindDeckButton(button, listeners.signal);
    state.paused = true;
    send(button, "pointerdown", press(1));
    state.paused = false;
    state.demo = true;
    send(button, "pointerdown", press(2));
    state.demo = false;
    send(button, "pointerdown", { ...press(3), button: 2 });
    expect(input.touchFiring("cannon-trigger")).toBe(false);
  });
});

describe("fire buttons", () => {
  it("fire while held, and are let go when the browser takes the pointer", () => {
    const { input, listeners } = setup();
    const { button } = deckButton("missile-trigger");
    input.bindDeckButton(button, listeners.signal);
    send(button, "pointerdown", press(7));
    expect(input.touchFiring("missile-trigger")).toBe(true);
    expect(input.touch).toEqual({ x: 0, y: 0 });
    send(button, "lostpointercapture", press(7));
    expect(input.touchFiring("missile-trigger")).toBe(false);
  });
});

describe("playfield drag", () => {
  const playfield = (width: number) =>
    Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ width }), setPointerCapture: () => {} });

  it("measures the drag from where it went down, a tenth of the playfield wide being full reach", () => {
    const { input, listeners } = setup();
    const canvas = playfield(400);
    input.bindPlayfield(canvas, listeners.signal);
    send(canvas, "pointerdown", press(3, 200, 300));
    send(canvas, "pointermove", press(3, 220, 260));
    expect(input.drag).toMatchObject({ x: 0.5, y: -1 });
    send(canvas, "pointermove", press(9, 400, 400));
    expect(input.drag).toMatchObject({ x: 0.5, y: -1 });
    send(canvas, "pointercancel", press(3));
    expect(input.drag).toBeUndefined();
  });

  it("does not start while paused or move a collapsed playfield", () => {
    const { input, state, listeners } = setup();
    const canvas = playfield(0);
    input.bindPlayfield(canvas, listeners.signal);
    state.paused = true;
    send(canvas, "pointerdown", press(1));
    expect(input.drag).toBeUndefined();
    state.paused = false;
    send(canvas, "pointerdown", press(1, 10, 10));
    send(canvas, "pointermove", press(1, 50, 50));
    expect(input.drag).toMatchObject({ x: 0, y: 0 });
  });
});

describe("keyboard", () => {
  it("holds steering keys until they are released, and stops page scrolling", () => {
    const { input, window } = setup();
    const down = send(window, "keydown", { code: "ArrowLeft" });
    expect(down.defaultPrevented).toBe(true);
    expect(input.keysHeld.has("ArrowLeft")).toBe(true);
    expect(input.keyboardUsed).toBe(true);
    send(window, "keyup", { code: "ArrowLeft" });
    expect(input.keysHeld.size).toBe(0);
  });

  it("leaves keys with modifiers, unknown keys and keys the page owns alone", () => {
    const { input, window } = setup({ pageOwnsKey: (event) => event.code === "Space" });
    for (const fields of [
      { code: "ArrowUp", ctrlKey: true },
      { code: "ArrowUp", metaKey: true },
      { code: "ArrowUp", altKey: true },
      { code: "KeyQ" },
      { code: "Space" },
    ])
      expect(send(window, "keydown", fields).defaultPrevented).toBe(false);
    expect(input.keysHeld.size).toBe(0);
    expect(input.keyboardUsed).toBe(false);
  });

  it("tells of the pause key going down once and being let go, and calls it off when the page is left", () => {
    const { calls, window } = setup();
    send(window, "keydown", { code: "Escape" });
    send(window, "keydown", { code: "Escape", repeat: true });
    send(window, "keyup", { code: "Escape" });
    send(window, "keyup", { code: "KeyC" });
    expect(calls).toMatchObject({ pause: 1, pauseUp: 1, pauseOff: 0 });
    send(window, "keydown", { code: "KeyP" });
    send(window, "blur");
    expect(calls).toMatchObject({ pause: 2, pauseUp: 1, pauseOff: 1 });
  });

  // "when paused, the user can still change their speed and drone options" (Edward, 2026-12-31).
  it("changes formation once per press, while paused too, and not once cleared", () => {
    const { calls, state, window } = setup();
    send(window, "keydown", { code: "KeyP" });
    send(window, "keydown", { code: "KeyP", repeat: true });
    send(window, "keydown", { code: "KeyC" });
    state.paused = true;
    send(window, "keydown", { code: "KeyC" });
    state.paused = false;
    state.cleared = true;
    send(window, "keydown", { code: "KeyC" });
    expect(calls).toMatchObject({ formation: 2, gear: 0, bomb: 0, controls: 0 });
  });

  it("fires a bomb once per press, and not while paused or cleared", () => {
    let paused = false,
      cleared = false;
    const { window, calls } = setup({ paused: () => paused, cleared: () => cleared });
    send(window, "keydown", { code: "KeyB" });
    send(window, "keydown", { code: "KeyB", repeat: true });
    paused = true;
    send(window, "keydown", { code: "KeyB" });
    paused = false;
    cleared = true;
    send(window, "keydown", { code: "KeyB" });
    expect(calls.bomb).toBe(1);
  });

  it("changes gear once per press, while paused too, and not once cleared", () => {
    const { calls, state, window } = setup();
    send(window, "keydown", { code: "KeyE" });
    send(window, "keydown", { code: "KeyE", repeat: true });
    state.paused = true;
    send(window, "keydown", { code: "KeyE" });
    state.paused = false;
    state.cleared = true;
    send(window, "keydown", { code: "KeyE" });
    expect(calls.gear).toBe(2);
  });

  it("shows or hides the touch controls with H, once per press, even while paused", () => {
    const { calls, state, window } = setup();
    send(window, "keydown", { code: "KeyH" });
    send(window, "keydown", { code: "KeyH", repeat: true });
    state.paused = true;
    send(window, "keydown", { code: "KeyH" });
    expect(calls.controls).toBe(2);
  });

  it("lets go of everything when the window loses focus", () => {
    const { input, window, listeners } = setup();
    const { button } = deckButton("steer");
    input.bindDeckButton(button, listeners.signal);
    send(window, "keydown", { code: "KeyD" });
    send(button, "pointerdown", press(1, 95, 50));
    input.drag = { id: 2, originX: 0, originY: 0, x: 1, y: 0 };
    send(window, "blur");
    expect(input.keysHeld.size).toBe(0);
    expect(input.touch).toEqual({ x: 0, y: 0 });
    expect(input.touchFiring("steer")).toBe(false);
    expect(input.drag).toBeUndefined();
  });

  it("lets go of keys and the deck when the page is hidden, and keys only when it shows again", () => {
    const { input, page, window, listeners } = setup();
    const { button } = deckButton("cannon-trigger");
    input.bindDeckButton(button, listeners.signal);
    send(button, "pointerdown", press(1));
    send(window, "keydown", { code: "KeyD" });
    send(page, "visibilitychange");
    expect(input.keysHeld.size).toBe(0);
    expect(input.touchFiring("cannon-trigger")).toBe(true);
    page.hidden = true;
    send(page, "visibilitychange");
    expect(input.touchFiring("cannon-trigger")).toBe(false);
  });

  it("stops listening once its listeners are aborted", () => {
    const { input, window, listeners } = setup();
    listeners.abort();
    send(window, "keydown", { code: "ArrowLeft" });
    expect(input.keysHeld.size).toBe(0);
  });
});
