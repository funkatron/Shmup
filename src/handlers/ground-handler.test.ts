import { describe, expect, it } from "vitest";
import type { GroundInk } from "../ground-art";
import { groundKinds } from "../ground-kinds";
import type { GroundEntry } from "../ground-script";
import { playfieldHeight } from "../resolution";
import { GroundHandler } from "./ground-handler";
import { fakeSprite, recordingContext, type FakeSprite } from "./test-context";

const frame = 1 / 60;
// Second 25 has no curtain near it, so no truce.
const flak: GroundEntry = { time: 25, kind: "flak", x: -150 };

function street(entries: GroundEntry[] = [flak], ship = { x: 180, y: 430 }) {
  const sprites: (ReturnType<typeof fakeSprite> & FakeSprite)[] = [];
  const handler = new GroundHandler(() => {
    sprites.push(fakeSprite(0, -100));
    return sprites.at(-1)!;
  }, entries);
  const { context, calls } = recordingContext(ship);
  let elapsed = 24.9;
  const fly = (seconds: number, active = true) => {
    for (let i = 0; i < Math.round(seconds / frame); i++) {
      const previousElapsed = elapsed;
      elapsed += frame;
      handler.step(frame, { elapsed, previousElapsed, active }, context);
    }
  };
  return { handler, context, calls, sprites, fly };
}
const named = (calls: unknown[][], name: string) => calls.filter((call) => call[0] === name);

describe("ground enemies", () => {
  it("come on with the street, and are targets only once on the screen", () => {
    const { handler, calls, sprites, fly } = street();
    fly(0.5);
    expect(handler.units).toHaveLength(1);
    expect(named(calls, "addActor")).toEqual([]);
    fly(1.5);
    expect(sprites[0].y).toBeGreaterThan(0);
    expect(named(calls, "addActor")).toEqual([["addActor", sprites[0]]]);
    expect(handler.owns(sprites[0])).toBe(true);
  });

  it("fire at the fighter from above it", () => {
    const { calls, fly } = street();
    fly(5);
    const shots = named(calls, "enemyShot") as [string, number, number, number, number][];
    expect(shots.length).toBeGreaterThanOrEqual(2 * groundKinds.flak.gun.shots);
    for (const [, , , , vy] of shots) expect(vy).toBeGreaterThan(0);
  });

  it("start no volley once the route is over", () => {
    const { calls, fly } = street();
    fly(5, false);
    expect(named(calls, "enemyShot")).toEqual([]);
  });

  it("take their hit points, then burst and score once, and ride on as a wreck that does nothing", () => {
    const { handler, context, calls, sprites, fly } = street();
    fly(3);
    calls.length = 0;
    for (let i = 0; i < groundKinds.flak.hp - 1; i++) handler.hit(sprites[0], 1, context);
    expect(named(calls, "playEnemyHit")).toHaveLength(groundKinds.flak.hp - 1);
    handler.hit(sprites[0], 1, context);
    handler.hit(sprites[0], 1, context);
    expect(named(calls, "addScore")).toEqual([["addScore", groundKinds.flak.score]]);
    expect(named(calls, "explode")).toHaveLength(1);
    expect(named(calls, "removeActors")).toHaveLength(1);
    expect(named(calls, "invalidateTarget")).toEqual([["invalidateTarget", sprites[0]]]);
    calls.length = 0;
    fly(2);
    expect(handler.units).toHaveLength(1);
    expect(named(calls, "enemyShot")).toEqual([]);
    expect(named(calls, "addActor")).toEqual([]);
  });

  it("are gone, sprite and all, once off the foot of the screen", () => {
    const { handler, calls, sprites, fly } = street();
    fly(14);
    expect(sprites[0].y).toBeGreaterThan(playfieldHeight);
    expect(sprites[0].destroyed).toBe(true);
    expect(handler.units).toEqual([]);
    expect(named(calls, "removeActors")).toEqual([["removeActors", [sprites[0]]]]);
  });

  it("cannot be flown into, by the fighter or its drones", () => {
    expect("contactArea" in new GroundHandler(() => fakeSprite(), [])).toBe(false);
  });

  it("drives a tank down the street faster than a turret stands", () => {
    const { handler, fly } = street([flak, { time: 25, kind: "tank", x: 0 }]);
    fly(4);
    const [turret, tank] = handler.units;
    expect(tank.y - turret.y).toBeGreaterThan(40);
  });

  it("draws each unit where shots find it", () => {
    const { handler, sprites, fly } = street([flak, { time: 25, kind: "tank", x: 0 }]);
    fly(4);
    const points: { x: number; y: number }[] = [];
    const ink: GroundInk = {
      fillStyle() {},
      lineStyle() {},
      fillCircle() {},
      lineBetween() {},
      strokePoints() {},
      fillPoints: (shape) => points.push(...shape),
    };
    for (const [i, unit] of handler.units.entries()) {
      points.length = 0;
      const all = handler.units;
      handler.units = [unit];
      handler.draw(ink, 28.9, 180);
      handler.units = all;
      const middle = points.reduce((sum, { x }) => sum + x, 0) / points.length;
      expect(Math.abs(middle - sprites[i].x)).toBeLessThan(8);
    }
  });
});
