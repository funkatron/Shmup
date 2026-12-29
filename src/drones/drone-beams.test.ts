import type Phaser from "phaser";
import { describe, expect, it } from "vitest";
import { droneRules, droneVolleyInterval } from "../drone-fire";
import { formationNames } from "../formation-hud";
import { fakeSprite, recordingInk, type FakeSprite } from "../handlers/test-context";
import type { EnemyShot } from "../enemy-shot";
import type { Obstacle } from "../valley";
import { DroneBeams, type BeamContext, type TerrainContact } from "./drone-beams";

type Image = Phaser.GameObjects.Image;
const frame = 1 / 60;
const sprite = (x: number, y: number) => fakeSprite(x, y) as Image;
const shotAt = (x: number, y: number): EnemyShot => ({ sprite: sprite(x, y), vx: 0, vy: 0 });
const open: TerrainContact = () => undefined;
type Point = { x: number; y: number };

function beamContext(hazards: unknown[] = []) {
  const calls: unknown[][] = [];
  const stats = { fired: 0, hits: 0, beams: { fired: 0, hits: 0 } };
  const context: BeamContext = {
    addInk: () => recordingInk(calls),
    stats,
    volleyCue: () => calls.push(["volleyCue"]),
    damageEnemy: (actor, damage) => calls.push(["damageEnemy", actor, damage]),
    damageBuilding: (obstacle, damage) => calls.push(["damageBuilding", obstacle, damage]),
    terrainImpact: () => calls.push(["terrainImpact"]),
    shotDestroyed: (shot) => calls.push(["shotDestroyed", shot]),
    halfWidth: () => 10,
    halfHeight: () => 10,
    isHazard: (actor) => hazards.includes(actor),
  };
  return { context, calls, stats };
}
const named = (calls: unknown[][], name: string) => calls.filter(([n]) => n === name);

describe("drone volleys", () => {
  const drones = () => [sprite(150, 400), sprite(210, 400)];

  it("fires every drone in a forward formation while the cannon is held, counting each beam", () => {
    const beams = new DroneBeams();
    const { context, calls, stats } = beamContext();
    beams.volley(frame, true, "Ahead", drones(), new Map(), context);
    expect(beams.beams).toHaveLength(2);
    expect(stats).toMatchObject({ fired: 2, beams: { fired: 2 } });
    expect(named(calls, "volleyCue")).toHaveLength(1);
  });

  it("holds fire with the cannon released", () => {
    const beams = new DroneBeams();
    const { context } = beamContext();
    beams.volley(frame, false, "Ahead", drones(), new Map(), context);
    expect(beams.beams).toEqual([]);
  });

  it("in Free and Defensive fires only from drones locked on a visible target", () => {
    for (const mode of ["Free", "Defensive"] as const) {
      const beams = new DroneBeams();
      const { context, calls } = beamContext();
      const [locked, idle] = drones();
      beams.volley(frame, true, mode, [locked, idle], new Map([[locked, sprite(150, 100)]]), context);
      expect(beams.beams.map((beam) => beam.drone)).toEqual([locked]);
      // With no lock at all nothing fires, and the clock waits so a new lock fires at once.
      const quiet = new DroneBeams();
      quiet.volley(frame, true, mode, [idle], new Map(), context);
      quiet.volley(frame, true, mode, [locked], new Map([[locked, sprite(150, 100)]]), context);
      expect(quiet.beams).toHaveLength(1);
      expect(named(calls, "volleyCue")).toHaveLength(2);
    }
  });

  it("fires again only after the volley interval", () => {
    const beams = new DroneBeams();
    const { context } = beamContext();
    const wing = drones();
    beams.volley(frame, true, "Ahead", wing, new Map(), context);
    beams.volley(droneVolleyInterval / 2, true, "Ahead", wing, new Map(), context);
    expect(beams.beams).toHaveLength(2);
    beams.volley(droneVolleyInterval / 2, true, "Ahead", wing, new Map(), context);
    expect(beams.beams).toHaveLength(4);
  });
});

describe("Defensive volleys", () => {
  const locked = () => {
    const drone = sprite(180, 360);
    return { drones: [drone], locks: new Map([[drone, sprite(180, 330)]]) };
  };

  it("fire on their own, without the cannon, every guard interval", () => {
    const beams = new DroneBeams();
    const { context } = beamContext();
    const { drones, locks } = locked();
    beams.volley(frame, false, "Defensive", drones, locks, context);
    expect(beams.beams).toHaveLength(1);
    beams.volley(droneRules.guardVolleySeconds - frame, false, "Defensive", drones, locks, context);
    expect(beams.beams).toHaveLength(1);
    beams.volley(frame, false, "Defensive", drones, locks, context);
    expect(beams.beams).toHaveLength(2);
  });

  it("are not held back by the longer wait left from a forward formation", () => {
    const beams = new DroneBeams();
    const { context } = beamContext();
    const { drones, locks } = locked();
    beams.volley(frame, true, "Ahead", drones, new Map(), context);
    beams.volley(frame, false, "Defensive", drones, locks, context);
    expect(beams.beams).toHaveLength(1);
    beams.volley(droneRules.guardVolleySeconds, false, "Defensive", drones, locks, context);
    expect(beams.beams).toHaveLength(2);
  });

  it("fire half-length, half-width beams", () => {
    // Fly one beam of each kind straight up for a while, then compare its length and widest glow.
    const flown = (mode: "Defensive" | "Ahead") => {
      const beams = new DroneBeams();
      const { context, calls } = beamContext();
      const { drones, locks } = locked();
      beams.volley(frame, mode === "Ahead", mode, drones, mode === "Ahead" ? new Map() : locks, context);
      // Ten frames carry the head 300 px, past both beams' full length.
      for (let i = 0; i < 10; i++) beams.update(frame, open, 0, [], [], context);
      const outlines = calls.filter(([name]) => name === "ink.fillPoints").map(([, points]) => points as Point[]);
      const span = (pick: (p: Point) => number) =>
        Math.max(...outlines.map((points) => Math.max(...points.map(pick)) - Math.min(...points.map(pick))));
      return { width: span((p) => p.x), length: span((p) => p.y) };
    };
    const guard = flown("Defensive"),
      normal = flown("Ahead");
    expect(guard.width).toBeCloseTo(normal.width * droneRules.guardBeamScale, 5);
    expect(guard.length).toBeCloseTo(normal.length * droneRules.guardBeamScale, 5);
  });

  it("still need the cannon in the other formations", () => {
    const beams = new DroneBeams();
    const { context } = beamContext();
    const { drones, locks } = locked();
    beams.volley(frame, false, "Free", drones, locks, context);
    expect(beams.beams).toEqual([]);
  });
});

describe("drone beams in flight", () => {
  function fired(from = { x: 180, y: 400 }) {
    const beams = new DroneBeams();
    const kit = beamContext();
    beams.volley(frame, true, "Ahead", [sprite(from.x, from.y)], new Map(), kit.context);
    return { beams, ...kit };
  }

  it("damages each enemy in its path once, however many frames it overlaps", () => {
    const { beams, context, calls, stats } = fired();
    const enemy = sprite(180, 330);
    for (let i = 0; i < 10; i++) beams.update(frame, open, 0, [enemy], [], context);
    expect(named(calls, "damageEnemy")).toEqual([["damageEnemy", enemy, droneRules.damage]]);
    expect(stats.beams.hits).toBe(1);
  });

  it("reaches 2 px past an enemy's hit box, and no further", () => {
    // The context gives every enemy a 10 px half width, so the beam reaches 12 px either side.
    const { beams, context, calls } = fired();
    const inside = sprite(180 + 11.5, 330),
      outside = sprite(180 - 12.5, 330);
    for (let i = 0; i < 10; i++) beams.update(frame, open, 0, [inside, outside], [], context);
    expect(named(calls, "damageEnemy").map(([, actor]) => actor)).toEqual([inside]);
  });

  it("passes enemies out of its path untouched", () => {
    const { beams, context, calls } = fired();
    for (let i = 0; i < 10; i++) beams.update(frame, open, 0, [sprite(60, 330)], [], context);
    expect(named(calls, "damageEnemy")).toEqual([]);
  });

  // Only Defensive beams destroy enemy fire (Edward, 2026-12-25).
  it.each(formationNames.filter((mode) => mode !== "Defensive"))("in %s, passes through enemy shots", (mode) => {
    const beams = new DroneBeams();
    const { context, calls, stats } = beamContext();
    const drone = sprite(180, 400);
    beams.volley(frame, true, mode, [drone], new Map([[drone, sprite(180, 100)]]), context);
    const shots = [shotAt(180, 380), shotAt(180, 360)];
    const before = [...shots];
    for (let i = 0; i < 10; i++) beams.update(frame, open, 0, [], shots, context);
    expect(shots).toEqual(before);
    expect(named(calls, "shotDestroyed")).toEqual([]);
    expect(stats.hits).toBe(0);
  });

  it("stops at a wall: damages the building, sparks, and is gone", () => {
    const { beams, context, calls } = fired();
    const tower = { entry: 12 } as Obstacle;
    const wall: TerrainContact = () => ({ obstacle: tower, fraction: 0.5 }) as ReturnType<TerrainContact>;
    beams.update(frame, wall, 0, [], [], context);
    expect(named(calls, "damageBuilding")).toEqual([["damageBuilding", tower, droneRules.damage]]);
    expect(named(calls, "terrainImpact")).toHaveLength(1);
    expect(beams.beams).toEqual([]);
  });

  it("is dropped once it has flown off the playfield", () => {
    const { beams, context } = fired();
    for (let i = 0; i < 120 && beams.beams.length; i++) beams.update(frame, open, 0, [], [], context);
    expect(beams.beams).toEqual([]);
  });

  // Defensive beams only shoot down enemy fire (Edward, 2026-12-19).
  function guardBeam(hazards: unknown[] = []) {
    const beams = new DroneBeams();
    const kit = beamContext(hazards);
    const drone = sprite(180, 400);
    beams.volley(frame, false, "Defensive", [drone], new Map([[drone, sprite(180, 300)]]), kit.context);
    return { beams, ...kit };
  }

  it("in Defensive, stops at the first enemy shot it meets", () => {
    const { beams, context, calls, stats } = guardBeam();
    const shots = [shotAt(180, 360), shotAt(180, 380)];
    const [far, near] = shots;
    for (let i = 0; i < 10; i++) beams.update(frame, open, 0, [], shots, context);
    expect(shots).toEqual([far]);
    expect((near.sprite as unknown as FakeSprite).destroyed).toBe(true);
    expect(named(calls, "shotDestroyed")).toEqual([["shotDestroyed", near]]);
    expect(stats.hits).toBe(1);
    expect(beams.beams).toEqual([]);
  });

  it("in Defensive, reaches 5 px around an enemy shot and no further", () => {
    for (const [offset, left] of [
      [4.5, 0],
      [5.5, 1],
    ]) {
      const { beams, context } = guardBeam();
      const shots = [shotAt(180 + offset, 370)];
      for (let i = 0; i < 10; i++) beams.update(frame, open, 0, [], shots, context);
      expect(shots).toHaveLength(left);
    }
  });

  it("in Defensive, passes over enemies and buildings without damaging them", () => {
    const { beams, context, calls } = guardBeam();
    for (let i = 0; i < 10; i++) beams.update(frame, open, 0, [sprite(180, 330)], [], context);
    expect(named(calls, "damageEnemy")).toEqual([]);
    const walled = guardBeam();
    const wall: TerrainContact = () =>
      ({ obstacle: { entry: 12 } as Obstacle, fraction: 0.5 }) as ReturnType<TerrainContact>;
    walled.beams.update(frame, wall, 0, [], [], walled.context);
    expect(named(walled.calls, "damageBuilding")).toEqual([]);
    expect(named(walled.calls, "terrainImpact")).toHaveLength(1);
    expect(walled.beams.beams).toEqual([]);
  });

  // A cruise missile is an enemy, yet a Defensive beam shoots it as it does a shot (issue #204).
  it("in Defensive, damages a cruise missile in its path while passing over a ship beside it", () => {
    const missile = sprite(180, 350);
    const ship = sprite(180, 330);
    const { beams, context, calls } = guardBeam([missile]);
    for (let i = 0; i < 10; i++) beams.update(frame, open, 0, [ship, missile], [], context);
    expect(named(calls, "damageEnemy").map(([, actor]) => actor)).toEqual([missile]);
  });

  it("clears every beam and its ink", () => {
    const { beams, calls } = fired();
    beams.clear();
    expect(beams.beams).toEqual([]);
    expect(named(calls, "ink.destroy")).toHaveLength(1);
  });
});
