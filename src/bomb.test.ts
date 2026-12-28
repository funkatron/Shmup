import { describe, expect, it } from "vitest";
import {
  blastBox,
  blastBurning,
  blastTouches,
  bombDamage,
  bombRules,
  dropsBomb,
  fireBomb,
  lightningOffset,
  shelterFighter,
  stepBlast,
  type BombBlast,
} from "./bomb";
import { playfieldWidth } from "./resolution";
import { newRun } from "./run-state";
import { stepSafety, survivalRules, takeHit } from "./survival";

const nose = { x: 180, y: 332 };
const at = (age: number): BombBlast => ({ ...nose, age });
const step = 1 / 60;
const costly = { invulnerable: false, demo: false, scripted: false, lost: false };

describe("fireBomb", () => {
  it("spends one bomb and starts a blast at the nose", () => {
    const run = { bombs: 2 };
    expect(fireBomb(run, nose)).toEqual({ ...nose, age: 0 });
    expect(run.bombs).toBe(1);
  });

  it("fires nothing with none held, and does not go below 0", () => {
    const run = { bombs: 0 };
    expect(fireBomb(run, nose)).toBeUndefined();
    expect(run.bombs).toBe(0);
  });
});

describe("the blast", () => {
  it("is half the playfield wide and reaches the top at 0.35 s", () => {
    const box = blastBox(at(0.35));
    expect(box.right - box.left).toBe(playfieldWidth / 2);
    expect(box.top).toBeCloseTo(0);
    expect(box.bottom).toBe(nose.y);
    expect(blastBox(at(0)).top).toBe(nose.y);
    expect(blastBox(at(0.175)).top).toBeCloseTo(nose.y / 2);
  });

  it("touches a target at its edge and not 1 px past it", () => {
    const area = { halfWidth: 10, halfHeight: 8 };
    const edge = nose.x + bombRules.halfWidth + area.halfWidth;
    expect(blastTouches(at(0.5), { x: edge, y: 100 }, area)).toBe(true);
    expect(blastTouches(at(0.5), { x: edge + 1, y: 100 }, area)).toBe(false);
    expect(blastTouches(at(0.5), { x: 180, y: nose.y + area.halfHeight }, area)).toBe(true);
    expect(blastTouches(at(0.5), { x: 180, y: nose.y + area.halfHeight + 1 }, area)).toBe(false);
  });

  it("strikes nothing past the playfield's sides, where a carrier flies on unseen", () => {
    const area = { halfWidth: 20, halfHeight: 8 };
    const beside = (x: number) => ({ x, y: 300, age: 0.5 });
    expect(blastTouches(beside(26), { x: -21, y: 100 }, area)).toBe(false);
    expect(blastTouches(beside(26), { x: -19, y: 100 }, area)).toBe(true);
    expect(blastTouches(beside(334), { x: playfieldWidth + 21, y: 100 }, area)).toBe(false);
  });

  it("touches nothing it has not yet reached, and nothing once it has stopped burning", () => {
    const high = { x: 180, y: 20 };
    expect(blastTouches(at(0.1), high)).toBe(false);
    expect(blastTouches(at(0.79), high)).toBe(true);
    expect(blastTouches(at(0.8), high)).toBe(false);
  });

  it("burns for 0.8 s and glows until 1.4 s", () => {
    expect(blastBurning(undefined)).toBe(false);
    expect(blastBurning(at(0.79))).toBe(true);
    expect(blastBurning(at(0.8))).toBe(false);
    expect(stepBlast(at(1.3), step)).toMatchObject(nose);
    expect(stepBlast(at(1.4 - step / 2), step)).toBeUndefined();
  });
});

describe("bombDamage", () => {
  it("is 75, and 150 for the Super Warden", () => {
    expect(bombDamage(false)).toBe(75);
    expect(bombDamage(true)).toBe(150);
  });
});

describe("dropsBomb", () => {
  it("makes every fourth carrier chip a bomb", () => {
    const drops = Array.from({ length: 9 }, (_, index) => index + 1);
    expect(drops.filter((drop) => dropsBomb(drop, 0, false))).toEqual([4, 8]);
  });

  it("makes none with three held or one already falling", () => {
    expect(dropsBomb(4, 2, false)).toBe(true);
    expect(dropsBomb(4, 3, false)).toBe(false);
    expect(dropsBomb(4, 0, true)).toBe(false);
  });
});

describe("shelterFighter", () => {
  it("lets no hit cost anything while the blast burns, and then lets one count", () => {
    const run = newRun();
    shelterFighter(run.fighter);
    for (let age = 0; age < 0.75; age += step) stepSafety(run.fighter, step);
    expect(takeHit(run, { reserves: 0 }, costly).kind).toBe("none");
    for (let age = 0; age < 0.1; age += step) stepSafety(run.fighter, step);
    expect(takeHit(run, { reserves: 0 }, costly).kind).toBe("life");
  });

  it("leaves a longer safe time alone", () => {
    const { fighter } = newRun();
    fighter.safeSeconds = survivalRules.safeSeconds;
    shelterFighter(fighter);
    expect(fighter.safeSeconds).toBe(survivalRules.safeSeconds);
  });

  it("keeps the bombs when a ship is lost", () => {
    const run = newRun();
    takeHit(run, { reserves: 0 }, costly);
    expect(run.bombs).toBe(bombRules.start);
  });
});

describe("the lightning", () => {
  it("drifts smoothly: no bend moves more than 2 px between frames", () => {
    for (let index = 0; index < 80; index++)
      for (let age = 0; age < bombRules.seconds; age += step)
        expect(Math.abs(lightningOffset(index, age + step) - lightningOffset(index, age))).toBeLessThanOrEqual(2);
  });
});
