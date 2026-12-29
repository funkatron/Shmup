import type Phaser from "phaser";
import { describe, expect, it } from "vitest";
import { droneRules } from "../drone-fire";
import { catchingDrone, droneCatchRadius } from "../enemy-shot";
import { fighterShotRadius } from "../fighter-shape";
import { fakeSprite, type FakeSprite } from "../handlers/test-context";
import { DroneWing, type DroneContext } from "./drone-wing-state";

type Image = Phaser.GameObjects.Image;
const frame = 1 / 60;
/** Long enough for the wing to scan for targets. */
const scan = 0.25;

function wingContext(ship = { x: 180, y: 400 }, hazards: Image[] = [], ground: Image[] = []) {
  const calls: unknown[][] = [];
  const context: DroneContext = {
    ship,
    spawnDrone: (x, y) => fakeSprite(x, y),
    burst: (x, y) => calls.push(["burst", x, y]),
    signalLock: () => calls.push(["signalLock"]),
    halfWidth: () => 20,
    hazards: () => hazards,
    isGround: (actor) => ground.includes(actor),
    struck: (actor) => calls.push(["struck", actor]),
  };
  return { context, calls };
}

function wingOf(count: number, ship?: { x: number; y: number }, hazards: Image[] = []) {
  const { context, calls } = wingContext(ship, hazards);
  const wing = new DroneWing();
  wing.setCount(count, context);
  return { wing, context, calls };
}

const enemy = (x: number, y: number) => fakeSprite(x, y) as Image;
const destroyed = (sprite: object) => (sprite as FakeSprite).destroyed;

describe("drone wing: health and reserves", () => {
  it("launches drones just above the fighter at full health", () => {
    const { wing } = wingOf(2);
    expect(wing.drones.map((d) => [d.x, d.y, d.hp])).toEqual([
      [180, 388, 3],
      [180, 388, 3],
    ]);
  });

  it("dims a hit drone, and on its third hit loses it and launches a reserve", () => {
    const { wing, context, calls } = wingOf(1);
    wing.reserves = 1;
    const first = wing.drones[0];
    const settle = () => wing.step(0.2, "Ahead", [], [], context);
    wing.damage(0, context);
    // A hit drone is white for a moment, then shows its health.
    expect(first.tint).toBe(0xffffff);
    settle();
    expect(first.tint).toBe(0xffccaa);
    wing.damage(0, context);
    expect(first.tint).toBe(0xffffff);
    settle();
    expect(first.tint).toBe(0xff8877);
    wing.damage(0, context);
    expect(destroyed(first)).toBe(true);
    expect(wing.reserves).toBe(0);
    expect(wing.drones).toHaveLength(1);
    expect(wing.drones[0]).not.toBe(first);
    expect(wing.drones[0].hp).toBe(3);
    expect(calls.filter(([name]) => name === "burst")).toHaveLength(3);
  });

  it("loses a drone for good with no reserve", () => {
    const { wing, context } = wingOf(1);
    for (let hit = 0; hit < 3; hit++) wing.damage(0, context);
    expect(wing.drones).toEqual([]);
  });

  it("removes drones and their locks when the count drops", () => {
    const { wing, context } = wingOf(3);
    const last = wing.drones[2];
    wing.locks.set(last, enemy(100, 100));
    wing.setCount(1, context);
    expect(wing.drones).toHaveLength(1);
    expect(destroyed(last)).toBe(true);
    expect(wing.locks.has(last)).toBe(false);
  });

  it("takes contact damage once per touch, and again only after separating", () => {
    const { wing, context } = wingOf(1);
    const hull = enemy(180, 300);
    const fly = (seconds: number) => wing.step(seconds, "Ahead", [hull], [], context);
    // Ahead holds the drone 44 px above the fighter; park the hull there.
    fly(1);
    hull.setPosition(wing.drones[0].x, wing.drones[0].y);
    fly(frame);
    fly(frame);
    expect(wing.drones[0].hp).toBe(2);
    hull.setPosition(0, 0);
    fly(frame);
    hull.setPosition(wing.drones[0].x, wing.drones[0].y);
    fly(frame);
    expect(wing.drones[0].hp).toBe(1);
  });
});

describe("drone wing: targets", () => {
  it("in Free, gives each drone its own enemy and signals each lock", () => {
    const { wing, context, calls } = wingOf(2);
    const a = enemy(100, 100),
      b = enemy(260, 100);
    wing.step(scan, "Free", [a, b], [], context);
    expect(new Set(wing.locks.values())).toEqual(new Set([a, b]));
    expect(calls.filter(([name]) => name === "signalLock")).toHaveLength(2);
  });

  it("in Free, lets every drone share a lone enemy", () => {
    const { wing, context } = wingOf(3);
    const lone = enemy(180, 100);
    wing.step(scan, "Free", [lone], [], context);
    expect([...wing.locks.values()]).toEqual([lone, lone, lone]);
  });

  it("in Defensive, locks enemy shots nearest the fighter, never enemies", () => {
    const { wing, context } = wingOf(1, { x: 180, y: 400 });
    const near = enemy(180, 340),
      far = enemy(180, 100);
    wing.step(scan, "Defensive", [enemy(180, 380)], [{ sprite: far }, { sprite: near }], context);
    expect([...wing.locks.values()]).toEqual([near]);
  });

  // Cruise missiles are enemies, but the drones guard against them as they do shots (issue #204).
  it("in Defensive, locks a cruise missile near the fighter as it would a shot", () => {
    const missile = enemy(180, 340);
    const { wing, context } = wingOf(1, { x: 180, y: 400 }, [missile]);
    wing.step(scan, "Defensive", [missile, enemy(180, 380)], [], context);
    expect([...wing.locks.values()]).toEqual([missile]);
  });

  it("reports what a drone flies into, so a cruise missile can burst on it", () => {
    const { wing, context, calls } = wingOf(1);
    const hull = enemy(180, 300);
    wing.step(1, "Ahead", [hull], [], context);
    hull.setPosition(wing.drones[0].x, wing.drones[0].y);
    wing.step(frame, "Ahead", [hull], [], context);
    wing.step(frame, "Ahead", [hull], [], context);
    expect(calls.filter(([name]) => name === "struck")).toEqual([["struck", hull]]);
  });

  it("flies over what is on the ground unhurt", () => {
    const turret = enemy(180, 300);
    const { context, calls } = wingContext(undefined, [], [turret]);
    const wing = new DroneWing();
    wing.setCount(1, context);
    wing.step(1, "Ahead", [turret], [], context);
    turret.setPosition(wing.drones[0].x, wing.drones[0].y);
    wing.step(frame, "Ahead", [turret], [], context);
    expect(calls.filter(([name]) => name === "struck" || name === "burst")).toEqual([]);
  });

  it("drops a lock whose target leaves the playfield", () => {
    const { wing, context } = wingOf(1);
    const target = enemy(180, 100);
    wing.step(scan, "Free", [target], [], context);
    target.setPosition(180, 500);
    wing.step(frame, "Free", [target], [], context);
    expect(wing.locks.size).toBe(0);
  });

  it("clears every lock in a formation that fires straight ahead", () => {
    const { wing, context } = wingOf(2);
    wing.step(scan, "Free", [enemy(100, 100), enemy(260, 100)], [], context);
    wing.step(frame, "Ahead", [enemy(100, 100)], [], context);
    expect(wing.locks.size).toBe(0);
  });

  it("forgets a destroyed target", () => {
    const { wing, context } = wingOf(2);
    const lone = enemy(180, 100);
    wing.step(scan, "Free", [lone], [], context);
    wing.forget(lone);
    expect(wing.locks.size).toBe(0);
  });
});

describe("drone wing: Defensive guard", () => {
  const ship = { x: 180, y: 400 };

  it("locks only shots inside the guard circle, at once rather than on the scan", () => {
    const { wing, context } = wingOf(2, ship);
    const inside = enemy(180, 400 - droneRules.guardRadius + 2),
      outside = enemy(180, 400 - droneRules.guardRadius - 2);
    wing.step(frame, "Defensive", [enemy(180, 380)], [{ sprite: outside }, { sprite: inside }], context);
    expect([...wing.locks.values()]).toEqual([inside]);
  });

  it("drops a lock once its shot leaves the guard circle", () => {
    const { wing, context } = wingOf(1, ship);
    const shot = enemy(180, 360);
    wing.step(frame, "Defensive", [], [{ sprite: shot }], context);
    shot.setPosition(180, 400 - droneRules.guardRadius - 5);
    wing.step(frame, "Defensive", [], [{ sprite: shot }], context);
    expect(wing.locks.size).toBe(0);
  });

  it("follows the guard circle's slider", () => {
    const radius = droneRules.guardRadius;
    droneRules.guardRadius = 120;
    try {
      const { wing, context } = wingOf(1, ship);
      const shot = enemy(180, 300);
      wing.step(frame, "Defensive", [], [{ sprite: shot }], context);
      expect([...wing.locks.values()]).toEqual([shot]);
    } finally {
      droneRules.guardRadius = radius;
    }
  });

  it("sends only the nearest drone to ram a shot inside the ram radius, and none in other formations", () => {
    const { wing, context } = wingOf(4, ship);
    wing.step(1, "Defensive", [], [], context);
    const shot = enemy(180 + droneRules.ramRadius - 4, 400);
    const nearest = [...wing.drones].sort(
      (a, b) => Math.hypot(a.x - shot.x, a.y - shot.y) - Math.hypot(b.x - shot.x, b.y - shot.y),
    )[0];
    wing.step(frame, "Defensive", [], [{ sprite: shot }], context);
    expect([...wing.rams]).toEqual([[nearest, shot]]);
    wing.step(frame, "Ahead", [], [{ sprite: shot }], context);
    expect(wing.rams.size).toBe(0);
  });

  it("rams a fast shot from the side before it reaches the fighter, at the cost of 1 HP", () => {
    const { wing, context } = wingOf(4, ship);
    wing.step(1, "Defensive", [], [], context);
    // The fastest enemy shot (a raider's, 350 px/s) comes in level from the right, away from the delta.
    const shot = enemy(180 + droneRules.guardRadius, 400);
    let caught = -1;
    let distance = Infinity;
    for (let i = 0; i < 60 && caught < 0; i++) {
      wing.step(frame, "Defensive", [], [{ sprite: shot }], context);
      shot.setPosition(shot.x - 350 * frame, shot.y);
      distance = Math.hypot(shot.x - ship.x, shot.y - ship.y);
      caught = catchingDrone(wing.drones, shot, droneCatchRadius("Defensive"));
    }
    expect(caught).toBeGreaterThanOrEqual(0);
    expect(distance).toBeGreaterThan(fighterShotRadius);
    const rammer = wing.drones[caught];
    wing.damage(caught, context);
    expect(rammer.hp).toBe(2);
  });
});

describe("drone wing: Trailing", () => {
  it("follows the path the fighter flew, and only the path after a restart", () => {
    const ship = { x: 100, y: 400 };
    const { wing, context } = wingOf(1, ship);
    // Fly right for a second: the drone trails behind, on the fighter's own line.
    for (let t = 0; t < 1; t += frame) {
      ship.x += 2;
      wing.step(frame, "Trailing", [], [], context);
    }
    expect(wing.drones[0].x).toBeLessThan(ship.x - 20);
    expect(wing.drones[0].y).toBeCloseTo(ship.y, 0);
    // The fighter stops. After a restart the path holds only where it now sits, so the drone closes
    // on it within 0.3 s; on the old path it would still be about 22 px behind, half a second back.
    wing.restartHistory();
    for (let t = 0; t < 0.3; t += frame) wing.step(frame, "Trailing", [], [], context);
    expect(wing.drones[0].x).toBeCloseTo(ship.x, 0);
  });
});
