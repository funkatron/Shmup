import { describe, expect, it } from "vitest";
import { droneRules } from "./drone-fire";
import { droneOrbit, droneSlot, droneTouches, ramDrone, steerDrone } from "./drone-wing";
import { deltaSlots } from "./formation-hud";
import { playfieldHeight, playfieldWidth } from "./resolution";

const ship = { x: 180, y: 400 };
const frame = 1 / 60;

describe("drone slots", () => {
  it("flies Ahead as a centred row in front of the nose", () => {
    const xs = [0, 1, 2, 3].map((i) => droneSlot("Ahead", i, 4, ship, [], 0, undefined).x - ship.x);
    expect(xs).toEqual([-27, -9, 9, 27]);
    expect(droneSlot("Ahead", 0, 4, ship, [], 0, undefined).y).toBe(ship.y - droneOrbit.ahead);
  });

  it("sits Free drones under their target, and Ahead while they have none", () => {
    const target = { x: 100, y: 120 };
    expect(droneSlot("Free", 0, 1, ship, [], 0, target)).toMatchObject({ x: 100, y: 164 });
    expect(droneSlot("Free", 0, 1, ship, [], 0, undefined)).toEqual(droneSlot("Ahead", 0, 1, ship, [], 0, undefined));
  });

  it("holds the Defensive delta around the fighter", () => {
    const slots = deltaSlots(3);
    for (let i = 0; i < 3; i++)
      expect(droneSlot("Defensive", i, 3, ship, [], 0, undefined)).toMatchObject({
        x: ship.x + slots[i].x,
        y: ship.y + slots[i].y,
      });
  });

  it("puts Roll drones evenly around the orbit, aimed outward", () => {
    const slots = [0, 1, 2, 3].map((i) => droneSlot("Roll", i, 4, ship, [], 0.3, undefined));
    for (const slot of slots) expect(Math.hypot(slot.x - ship.x, slot.y - ship.y)).toBeCloseTo(droneOrbit.roll, 9);
    expect(slots[1].angle - slots[0].angle).toBeCloseTo(Math.PI / 2, 12);
    expect(slots[0].x - ship.x).toBeCloseTo(Math.sin(0.3) * droneOrbit.roll, 9);
  });

  it("fans Spread drones out ahead, the inner pair first", () => {
    const angles = [0, 1, 2, 3].map((i) => droneSlot("Spread", i, 4, ship, [], 0, undefined).angle);
    expect(angles.map((a) => Math.round((a * 4) / Math.PI))).toEqual([-1, 1, -3, 3]);
  });

  it("follows the fighter's path when Trailing, and lines up behind it before there is one", () => {
    const history = Array.from({ length: 64 }, (_, i) => ({ x: i, y: 1000 + i }));
    expect(droneSlot("Trailing", 0, 2, ship, history, 0, undefined)).toMatchObject({ x: 12, y: 1012 });
    expect(droneSlot("Trailing", 9, 10, ship, history, 0, undefined)).toMatchObject({ x: 63, y: 1063 });
    const early = [0, 1].map((i) => droneSlot("Trailing", i, 2, ship, [], 0, undefined));
    expect(early[0].x).toBe(ship.x);
    expect(early[1].y - early[0].y).toBe(12);
    expect(early[0].y).toBeGreaterThan(ship.y);
  });
});

describe("drone steering", () => {
  it("moves at its formation's speed, slower while hunting in Free", () => {
    const from = { x: 180, y: 300, rotation: 0 };
    const slot = { x: 180, y: 100, angle: 0 };
    expect(300 - steerDrone(from, slot, undefined, "Ahead", frame).y).toBeCloseTo(232.5 / 60, 9);
    expect(300 - steerDrone(from, slot, undefined, "Free", frame).y).toBeCloseTo(90 / 60, 9);
  });

  it("arrives without overshooting", () => {
    const pose = steerDrone({ x: 100, y: 100, rotation: 0 }, { x: 101, y: 100, angle: 0 }, undefined, "Ahead", frame);
    expect(pose).toMatchObject({ x: 101, y: 100 });
  });

  it("stays inside the playfield's edges", () => {
    let pose = { x: 20, y: 20, rotation: 0 };
    for (let i = 0; i < 120; i++) pose = steerDrone(pose, { x: -50, y: 900, angle: 0 }, undefined, "Ahead", frame);
    expect(pose.x).toBeCloseTo(5, 9);
    expect(pose.y).toBeCloseTo(playfieldHeight - 5, 9);
    expect(playfieldWidth - 5).toBeGreaterThan(pose.x);
  });

  it("turns toward its target at most half a turn per second, the short way round", () => {
    const pose = { x: 100, y: 200, rotation: 0 };
    const slot = { x: 100, y: 200, angle: 0 };
    const right = steerDrone(pose, slot, { x: 200, y: 200 }, "Free", frame);
    expect(right.rotation).toBeCloseTo(Math.PI / 60, 12);
    const wrapped = steerDrone({ ...pose, rotation: 3 }, slot, { x: 99, y: 300 }, "Free", frame);
    expect(wrapped.rotation).toBeGreaterThan(3);
  });

  it("settles on the slot's heading when it has no target", () => {
    let pose = { x: 100, y: 100, rotation: 0 };
    for (let i = 0; i < 60; i++) pose = steerDrone(pose, { x: 100, y: 100, angle: 0.5 }, undefined, "Roll", frame);
    expect(pose.rotation).toBeCloseTo(0.5, 9);
  });
});

describe("drone contact", () => {
  it("touches an enemy within its half width plus 3 px and 13 px up or down", () => {
    const enemy = { x: 100, y: 100 };
    expect(droneTouches({ x: 123, y: 113 }, enemy, 20)).toBe(true);
    expect(droneTouches({ x: 123.5, y: 100 }, enemy, 20)).toBe(false);
    expect(droneTouches({ x: 100, y: 86.5 }, enemy, 20)).toBe(false);
  });
});

describe("drone turning at the half-turn boundary", () => {
  it("wraps headings exactly as Phaser's Angle.Wrap does, so a drone facing straight away turns the same way", async () => {
    // Phaser ships this file without its own types; the whole package needs a browser to load.
    // @ts-expect-error -- untyped CommonJS module, typed by the cast below.
    const { default: phaserWrap } = (await import("phaser/src/math/angle/Wrap.js")) as {
      default: (angle: number) => number;
    };
    const slot = { x: 100, y: 200, angle: 0 };
    for (const rotation of [0, Math.PI, -Math.PI, 1, -2.5]) {
      for (const offset of [Math.PI, -Math.PI, 3 * Math.PI, 0.5]) {
        const turn = steerDrone(
          { x: 100, y: 200, rotation },
          { ...slot, angle: rotation + offset },
          undefined,
          "Roll",
          1,
        );
        const expected = rotation + Math.max(-Math.PI, Math.min(Math.PI, phaserWrap(rotation + offset - rotation)));
        expect(turn.rotation).toBe(expected);
      }
    }
  });
});

describe("Defensive flight", () => {
  it("turns three times as fast in Defensive as in the other formations", () => {
    const pose = { x: 180, y: 300, rotation: 0 };
    const slot = { x: 180, y: 300, angle: 0 };
    const target = { x: 300, y: 300 };
    const normal = steerDrone(pose, slot, target, "Ahead", frame).rotation;
    const defensive = steerDrone(pose, slot, target, "Defensive", frame).rotation;
    expect(normal).toBeCloseTo(Math.PI * frame, 9);
    expect(defensive).toBeCloseTo(normal * droneRules.guardTurnScale, 9);
  });

  it("rams at the ram speed, nose first, and stops on the shot", () => {
    const drone = { x: 180, y: 300 };
    const shot = { x: 180, y: 400 };
    const step = ramDrone(drone, shot, frame);
    expect(step.y - drone.y).toBeCloseTo(droneRules.ramSpeed * frame, 9);
    expect(step.rotation).toBeCloseTo(Math.PI, 9);
    expect(ramDrone(drone, shot, 1)).toMatchObject(shot);
  });
});
