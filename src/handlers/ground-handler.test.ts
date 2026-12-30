import { describe, expect, it } from "vitest";
import type { GroundInk } from "../ground-art";
import type { CruiseCourse } from "../cruise-missile";
import { trainCarSpacing } from "../ground-art";
import { groundKinds, gunboatWeave, trainBonus } from "../ground-kinds";
import type { GroundEntry } from "../ground-script";
import { playfieldHeight } from "../resolution";
import { samRules } from "../sam";
import { cityScrollSpeed } from "../scenery";
import { GroundHandler } from "./ground-handler";
import { fakeSprite, recordingContext, type FakeSprite } from "./test-context";
import { pinRules } from "../test-rules";

pinRules();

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
    // Long enough for two volleys at the shipped rate of fire.
    fly(6.5);
    const shots = named(calls, "enemyShot") as [string, number, number, number, number][];
    expect(shots.length).toBeGreaterThanOrEqual(2 * groundKinds.flak.gun!.rules.shots);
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

  it("sizes its lock brackets to what is drawn, not to its hidden sprite", () => {
    const { handler, sprites, fly } = street();
    fly(4);
    const { halfHeight } = handler.lockBrackets(sprites[0]);
    expect(halfHeight).toBeGreaterThan(handler.hitArea(sprites[0]).halfHeight);
    expect(halfHeight).toBeLessThan(handler.hitArea(sprites[0]).halfHeight + 12);
  });

  it("launches a SAM vehicle's missiles from its raised rack, to seek the fighter", () => {
    const { handler, calls, fly } = street([{ time: 25, kind: "sam", x: 0 }]);
    fly(samRules.firstDrive + 0.1);
    const { y } = handler.units[0];
    fly(samRules.raise + samRules.gap + 0.3);
    const missiles = named(calls, "cruiseMissile") as [string, number, number, number, number, CruiseCourse][];
    expect(missiles).toHaveLength(samRules.missiles);
    for (const [, , , , , course] of missiles) {
      expect(course.seek).toBeDefined();
      expect(course.silo!.y).toBeLessThan(handler.units[0].sprite.y);
    }
    // It stood still on the street while it fired: only the scroll moved it.
    expect(handler.units[0].y - y).toBeLessThan((samRules.raise + samRules.gap + 0.3 + 0.1) * cityScrollSpeed + 5);
  });

  it("silences a SAM vehicle destroyed while its rack goes up", () => {
    const { handler, context, calls, sprites, fly } = street([{ time: 25, kind: "sam", x: 0 }]);
    fly(samRules.firstDrive + 0.4);
    handler.hit(sprites[0], 99, context);
    fly(4);
    expect(named(calls, "cruiseMissile")).toEqual([]);
  });

  it("keeps a train's cars coupled, wrecked or not, and pays its bonus with the last", () => {
    const train = (["engine", "guns", "cannon", "guns"] as const).map((kind, car) => ({
      time: 25,
      kind,
      x: -12,
      behind: car * trainCarSpacing,
      train: 25,
    }));
    const { handler, context, calls, sprites, fly } = street(train);
    fly(4);
    const spacing = () => handler.units.slice(1).map((unit, i) => handler.units[i].y - unit.y);
    handler.hit(sprites[0], 99, context);
    fly(1);
    for (const gap of spacing()) expect(gap).toBeCloseTo(trainCarSpacing);
    for (const sprite of sprites.slice(1)) handler.hit(sprite, 99, context);
    const scores = named(calls, "addScore").map(([, points]) => points as number);
    expect(scores.slice(0, 3)).toEqual([groundKinds.engine.score, groundKinds.guns.score, groundKinds.cannon.score]);
    expect(scores[3]).toBe(groundKinds.guns.score + trainBonus);
  });

  it("pays no bonus for a train once one of its cars has got away", () => {
    const train = (["engine", "guns"] as const).map((kind, car) => ({
      time: 25,
      kind,
      x: -12,
      behind: car * trainCarSpacing,
      train: 25,
    }));
    const { handler, context, calls, sprites, fly } = street(train);
    fly(4);
    while (handler.units.length > 1) fly(0.1);
    handler.hit(sprites[1], 99, context);
    expect(named(calls, "addScore")).toEqual([["addScore", groundKinds.guns.score]]);
  });

  it("keeps a weaving gunboat in the port's channel", () => {
    const { handler, fly } = street([{ time: 25, kind: "gunboat", x: 36 }]);
    fly(9);
    expect(36 + gunboatWeave.reach + groundKinds.gunboat.hit.halfWidth).toBeLessThan(80);
    expect(handler.units).toHaveLength(1);
  });
});
