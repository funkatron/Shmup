import { describe, expect, it } from "vitest";
import { keyboardInput } from "./keyboard";
import { eightWay, moveShip, padDirection, steerDirection, touchDirection } from "./steering";

const limits = { left: 26, right: 334, top: 28, bottom: 454 };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
type Pad = { buttons: { pressed: boolean }[]; axes: number[] };
type Drag = { x: number; y: number } | undefined;

// The game's steering before it moved here (build 881c816), kept verbatim apart from the demo flight,
// which stays in the game, and Phaser's Clamp, which is Math.max(min, Math.min(max, value)).
function oldSteer(
  ship: { x: number; y: number },
  pad: Pad | undefined,
  keysHeld: Set<string>,
  touchX: number,
  touchY: number,
  pointer: Drag,
  seconds: number,
) {
  const held = (index: number) => Number(pad?.buttons[index]?.pressed ?? false);
  let x = held(15) - held(14);
  let y = held(13) - held(12);
  if (!x && !y) {
    const stickX = pad?.axes[0] ?? 0;
    const stickY = pad?.axes[1] ?? 0;
    if (Math.hypot(stickX, stickY) >= 0.3) {
      const eighthTurn = Math.PI / 4;
      const angle = Math.round(Math.atan2(stickY, stickX) / eighthTurn) * eighthTurn;
      x = Math.round(Math.cos(angle));
      y = Math.round(Math.sin(angle));
    }
  }
  const keys = keyboardInput(keysHeld);
  if (keys.x || keys.y) {
    x = keys.x;
    y = keys.y;
  }
  if (touchX || touchY) {
    x = touchX;
    y = touchY;
  }
  if (pointer) {
    x = pointer.x;
    y = pointer.y;
  }
  const length = Math.hypot(x, y);
  if (length) {
    const distance = 210 * seconds * Math.min(1, length);
    ship.x = clamp(ship.x + (distance * x) / length, limits.left, limits.right);
    ship.y = clamp(ship.y + (distance * y) / length, limits.top, limits.bottom);
  }
  return length > 0;
}
// The touch steer pad before it moved here: a finger at (dx, dy) from the centre of a pad `width` wide.
function oldTouch(dx: number, dy: number, width: number) {
  const angle = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4;
  const moving = Math.hypot(dx, dy) > width * 0.12;
  return { x: moving ? Math.round(Math.cos(angle)) : 0, y: moving ? Math.round(Math.sin(angle)) : 0 };
}

const padWith = (pressed: number[], axes: number[]): Pad => ({
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i) })),
  axes,
});

describe("steering", () => {
  it("moves the fighter exactly as before for every mix of controller, keys, touch and drag", () => {
    const pads: (Pad | undefined)[] = [undefined, padWith([], [0, 0])];
    for (const buttons of [[12], [13], [14], [15], [12, 15], [14, 15], [12, 13, 14]])
      pads.push(padWith(buttons, [0, 0]));
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * Math.PI * 2;
      for (const reach of [0.1, 0.29, 0.3, 0.55, 1])
        pads.push(padWith([], [reach * Math.cos(angle), reach * Math.sin(angle)]));
    }
    pads.push(padWith([14], [0.9, 0.9]));
    const keySets = [[], ["ArrowLeft"], ["KeyW", "KeyD"], ["ArrowLeft", "ArrowRight"], ["KeyS", "ArrowUp", "KeyA"]];
    const touches = [
      [0, 0],
      [1, 0],
      [-1, 1],
    ];
    const drags: Drag[] = [undefined, { x: 0, y: 0 }, { x: 0.4, y: -0.2 }, { x: 3, y: 2 }];
    const starts = [
      { x: 180, y: 360 },
      { x: 27, y: 453 },
      { x: 334, y: 28 },
    ];
    let moves = 0;
    for (const pad of pads)
      for (const keys of keySets)
        for (const [touchX, touchY] of touches)
          for (const drag of drags)
            for (const start of starts) {
              const before = { ...start };
              const moved = oldSteer(before, pad, new Set(keys), touchX, touchY, drag, 1 / 60);
              const direction = steerDirection({
                pad: padDirection(pad),
                keys: keyboardInput(new Set(keys)),
                touch: { x: touchX, y: touchY },
                drag,
              });
              const now = moveShip(start, direction, 1 / 60, limits);
              expect(now ?? start).toEqual(before);
              expect(now !== undefined).toBe(moved);
              if (moved) moves++;
            }
    expect(moves).toBeGreaterThan(1000);
  });

  it("reads the touch steer pad exactly as before", () => {
    for (let dx = -60; dx <= 60; dx += 1.5)
      for (let dy = -60; dy <= 60; dy += 1.5) expect(touchDirection(dx, dy, 100)).toEqual(oldTouch(dx, dy, 100));
  });

  it("snaps to the nearest of eight directions", () => {
    expect(eightWay(1, 0.3)).toEqual({ x: 1, y: 0 });
    expect(eightWay(1, 0.5)).toEqual({ x: 1, y: 1 });
    expect(eightWay(-0.2, -1)).toEqual({ x: 0, y: -1 });
  });

  it("ignores a stick inside its dead zone and prefers the d-pad", () => {
    expect(padDirection(padWith([], [0.2, 0.2]))).toEqual({ x: 0, y: 0 });
    expect(padDirection(padWith([14], [1, 0]))).toEqual({ x: -1, y: 0 });
    expect(padDirection(undefined)).toEqual({ x: 0, y: 0 });
  });

  it("keeps steering by drag while the finger rests, over held keys", () => {
    const keys = keyboardInput(new Set(["ArrowLeft"]));
    expect(steerDirection({ pad: { x: 0, y: 0 }, keys, touch: { x: 0, y: 0 }, drag: { x: 0, y: 0 } })).toEqual({
      x: 0,
      y: 0,
    });
  });

  it("flies at the speed it is given, and at the fighter's own without one", () => {
    const from = { x: 100, y: 200 };
    expect(moveShip(from, { x: 1, y: 0 }, 0.5, limits, 100)).toEqual({ x: 150, y: 200 });
    expect(moveShip(from, { x: 1, y: 0 }, 0.5, limits)).toEqual({ x: 205, y: 200 });
  });

  it("stops at the edges of the playfield", () => {
    expect(moveShip({ x: 30, y: 200 }, { x: -1, y: 0 }, 1, limits)).toEqual({ x: 26, y: 200 });
  });
});
