import { describe, expect, it } from "vitest";
import {
  blastBox,
  blastBurning,
  blastTouches,
  bombDamage,
  bombRules,
  columnShare,
  drawBombBlast,
  dropsBomb,
  fireBomb,
  lightningOffset,
  shelterFighter,
  stepBlast,
  type BombBlast,
} from "./bomb";
import { recordingInk } from "./handlers/test-context";
import { playfieldWidth } from "./resolution";
import { newRun } from "./run-state";
import { stepSafety, survivalRules, takeHit } from "./survival";
import { pinRules } from "./test-rules";

pinRules();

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
  it("is 125, and 150 for the Super Warden", () => {
    expect(bombDamage(false)).toBe(125);
    expect(bombDamage(true)).toBe(150);
  });
});

describe("dropsBomb", () => {
  it("makes every fourth carrier chip a bomb", () => {
    const drops = Array.from({ length: 9 }, (_, index) => index + 1);
    expect(drops.filter((drop) => dropsBomb(drop, 0, false))).toEqual([4, 8]);
  });

  // Edward, 2026-12-30: "not drop smart bomb chips unless the player does not have any."
  it("makes none while any is held or one is already falling", () => {
    expect(dropsBomb(4, 0, false)).toBe(true);
    for (const held of [1, 2, 3]) expect(dropsBomb(4, held, false)).toBe(false);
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

describe("the picture", () => {
  /** Every point the blast's filled shapes are drawn through. */
  const drawn = (age: number, mounts: { x: number; y: number }[] = []) => {
    const calls: unknown[][] = [];
    drawBombBlast(recordingInk(calls), at(age), mounts);
    return calls.filter(([name]) => name === "ink.fillPoints").flatMap(([, points]) => points as typeof mounts);
  };

  it("grows from a point at the nose to its full width, widening all the way", () => {
    const heights = Array.from({ length: 20 }, (_, index) => nose.y - index * 5);
    const shares = heights.map((y) => columnShare(at(0.5), y));
    expect(shares[0]).toBe(0);
    expect(shares.at(-1)).toBe(1);
    shares.slice(1).forEach((width, index) => expect(width).toBeGreaterThanOrEqual(shares[index]));
    const base = drawn(0.5).filter(({ y }) => y > nose.y - 1);
    for (const { x } of base) expect(Math.abs(x - nose.x)).toBeLessThan(15);
  });

  it("stays inside what the blast strikes, once its front has reached the top", () => {
    const box = blastBox(at(0.5));
    for (const { x, y } of drawn(0.5)) {
      expect(x).toBeGreaterThanOrEqual(box.left - 1e-9);
      expect(x).toBeLessThanOrEqual(box.right + 1e-9);
      expect(y).toBeLessThanOrEqual(box.bottom);
    }
  });

  it("streams from each mount, wherever it is, until just after the burning stops", () => {
    const mounts = [
      { x: 150, y: 380 },
      { x: 300, y: 200 },
      { x: 20, y: 470 },
    ];
    const near = (age: number, mount: { x: number; y: number }) =>
      drawn(age, mounts).some(({ x, y }) => Math.hypot(x - mount.x, y - mount.y) < 4);
    for (const mount of mounts) {
      expect(near(0, mount)).toBe(true);
      expect(near(0.5, mount)).toBe(true);
      expect(near(1.2, mount)).toBe(false);
    }
  });
});

describe("the lightning", () => {
  it("drifts smoothly: no bend moves more than 2 px between frames", () => {
    for (let index = 0; index < 80; index++)
      for (let age = 0; age < bombRules.seconds; age += step)
        expect(Math.abs(lightningOffset(index, age + step) - lightningOffset(index, age))).toBeLessThanOrEqual(2);
  });
});
