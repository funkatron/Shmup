import { afterEach, describe, expect, it } from "vitest";
import type { ReaperArrival } from "../encounters";
import type { FlightContext } from "../flight-context";
import { reaperCrackedShare, reaperRules, reaperStriking, reaperUnveilShare } from "../reaper";
import { ReaperHandler, reaperKillScore } from "./reaper-handler";
import { fakeSprite, recordingContext } from "./test-context";
import type { WardenFear } from "../warden-fear";
import { pinRules } from "../test-rules";

pinRules();

function reaperWith(hp: number) {
  const handler = new ReaperHandler();
  const sprite = fakeSprite(180, 120);
  handler.reapers = [
    {
      sprite,
      arrives: 0,
      lane: 0,
      firstCooldown: 0,
      spawned: true,
      hp,
      bladeHit: false,
      age: 0,
      phase: 0,
      attack: 0,
      attackAge: 0,
      volley: 0,
      cooldown: 0,
      aim: 0,
    },
  ];
  return { handler, sprite };
}

describe("reaper handler", () => {
  const cracked = reaperRules.hp * reaperCrackedShare;

  it("owns only its Reapers' sprites", () => {
    const { handler, sprite } = reaperWith(reaperRules.hp);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("flashes the whole hull while above the cracked share", () => {
    const { handler, sprite } = reaperWith(reaperRules.hp);
    const { context, calls } = recordingContext();
    handler.hit(sprite, reaperRules.hp - cracked - 1, context);
    expect(handler.reapers[0].hp).toBe(cracked + 1);
    expect(calls).toEqual([["flashHull", sprite, "warden"]]);
  });

  it("flashes the cracked hull at the cracked share and below", () => {
    const { handler, sprite } = reaperWith(cracked + 1);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 1, context);
    expect(handler.reapers[0].hp).toBe(cracked);
    expect(calls).toEqual([["flashHull", sprite, "warden-cracked"]]);
  });

  it("downs a Reaper at zero: hides it, scores, drops its locks and explodes as a Reaper", () => {
    const { handler, sprite } = reaperWith(2);
    const { context, calls } = recordingContext();
    handler.hit(sprite, 9, context);
    expect(handler.reapers[0].hp).toBe(0);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", reaperKillScore],
      ["invalidateTarget", sprite],
      ["explode", 180, 120, "carrier", "reaper"],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = reaperWith(10);
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.reapers[0].hp).toBe(10);
    expect(calls).toEqual([]);
  });
});

describe("Reaper flight", () => {
  const { cloak } = reaperRules;
  afterEach(() => void (reaperRules.cloak = cloak));
  const frame = 1 / 60;

  function route(arrivals: ReaperArrival[] = [{ time: 10, lane: 0 }]) {
    const handler = new ReaperHandler();
    handler.reset(arrivals, () => fakeSprite(180, -100).setVisible(false));
    return handler;
  }

  it("starts each flight with one hidden, full-strength Reaper per arrival", () => {
    const handler = route([
      { time: 10, lane: 0 },
      { time: 50, lane: 1 },
    ]);
    expect(handler.reapers.map((r) => [r.arrives, r.lane, r.spawned, r.hp])).toEqual([
      [10, 0, false, reaperRules.hp],
      [50, 1, false, reaperRules.hp],
    ]);
  });

  /** Flies the route until `done`, or for `seconds`. */
  function fly(handler: ReaperHandler, context: FlightContext, seconds: number, done = () => false) {
    for (let t = 0; t < seconds && !done(); t += frame)
      handler.step(frame, { elapsed: 10 + t, untilBoss: 100 }, context);
  }

  // Edward, 2026-12-28: "be cloaked, sort of like in the movie Predator, and then they reveal themselves and attack."
  it("slides in cloaked: no growl, no health bar, no lock, no contact, until its cloak falls", () => {
    const handler = route();
    const { context, calls } = recordingContext();
    fly(handler, context, 3);
    const { sprite } = handler.reapers[0];
    expect(sprite.visible).toBe(true);
    expect(calls).toEqual([]);
    expect(handler.hidden(sprite)).toBe(true);
    expect(handler.contactArea(sprite)).toBeUndefined();
    fly(handler, context, 3, () => calls.some(([name]) => name === "cue"));
    expect(calls[0]).toEqual(["cue", "wardenGrowl"]);
    fly(handler, context, 1);
    expect(handler.hidden(sprite)).toBe(false);
    expect(handler.contactArea(sprite)).toBeDefined();
    expect(calls.some(([name]) => name === "ink.fillRect")).toBe(true);
  });

  it("can be shot while cloaked, and drops its cloak once badly hit", () => {
    const handler = route();
    const { context, calls } = recordingContext();
    fly(handler, context, 2);
    handler.hit(handler.reapers[0].sprite, reaperRules.hp * (1 - reaperUnveilShare) + 1, context);
    expect(calls.map(([name]) => name)).toEqual(["flashHull"]);
    fly(handler, context, frame);
    expect(calls.filter(([name]) => name === "cue")).toHaveLength(1);
  });

  it("growls for each twin as its own cloak falls", () => {
    const handler = route([
      { time: 10, lane: -1 },
      { time: 10, lane: 1 },
    ]);
    const { context, calls } = recordingContext();
    fly(handler, context, 12);
    expect(calls.filter(([name]) => name === "cue")).toHaveLength(2);
  });

  it("waits for its arrival time, then, tuned to no cloak, drops in with a growl and its health bar", () => {
    reaperRules.cloak = 0;
    const handler = route();
    const { context, calls } = recordingContext();
    handler.step(frame, { elapsed: 9, untilBoss: 100 }, context);
    expect(calls).toEqual([]);
    handler.step(frame, { elapsed: 10, untilBoss: 100 }, context);
    const reaper = handler.reapers[0];
    expect(reaper.spawned).toBe(true);
    expect(reaper.sprite.visible).toBe(true);
    expect(reaper.sprite.texture).toBe("warden");
    expect(calls[0]).toEqual(["cue", "wardenGrowl"]);
    expect(calls.filter(([name]) => name === "ink.fillRect")).toHaveLength(2);
  });

  it("lets only one uncloaked twin growl, since they arrive together", () => {
    reaperRules.cloak = 0;
    const handler = route([
      { time: 10, lane: -1 },
      { time: 10, lane: 1 },
    ]);
    const { context, calls } = recordingContext();
    handler.step(frame, { elapsed: 10, untilBoss: 100 }, context);
    expect(calls.filter(([name]) => name === "cue")).toEqual([["cue", "wardenGrowl"]]);
  });

  // Damage speeds a Reaper's recovery, so a hurt twin gains on the other over the fight.
  it.each([
    [1, 1],
    [0.1, 1],
    [1, 0.1],
    [0.1, 0.1],
  ])("lets only one twin strike at a time, with %d and %d of their hit points left", (left, right) => {
    const handler = route([
      { time: 10, lane: -1 },
      { time: 10, lane: 1 },
    ]);
    const { context } = recordingContext({ x: 180, y: 400 });
    const strikes = [0, 0];
    const before = [false, false];
    for (let t = 0; t < 60; t += frame) {
      handler.step(frame, { elapsed: 10 + t, untilBoss: 100 }, context);
      [left, right].forEach((share, i) => (handler.reapers[i].hp = reaperRules.hp * share));
      const now = handler.reapers.map(reaperStriking);
      expect(now).not.toEqual([true, true]);
      now.forEach((striking, i) => (strikes[i] += striking && !before[i] ? 1 : 0));
      before.splice(0, 2, ...now);
    }
    // They take turns: neither is kept waiting for long.
    expect(Math.min(...strikes)).toBeGreaterThan(8);
    expect(Math.abs(strikes[0] - strikes[1])).toBeLessThanOrEqual(2);
  });

  it("lets a twin strike once the other is downed in mid-strike", () => {
    const handler = route([
      { time: 10, lane: -1 },
      { time: 10, lane: 1 },
    ]);
    const { context } = recordingContext({ x: 180, y: 400 });
    const [left, right] = handler.reapers;
    for (let t = 0; t < 10 && !reaperStriking(left); t += frame)
      handler.step(frame, { elapsed: 10 + t, untilBoss: 100 }, context);
    handler.hit(left.sprite, reaperRules.hp, context);
    for (let t = 0; t < 4 && !reaperStriking(right); t += frame)
      handler.step(frame, { elapsed: 14 + t, untilBoss: 100 }, context);
    expect(reaperStriking(right)).toBe(true);
  });

  it("does not arrive in the last three seconds before the Super Warden", () => {
    const handler = route();
    const { context, calls } = recordingContext();
    handler.step(frame, { elapsed: 10, untilBoss: 3 }, context);
    expect(handler.reapers[0].spawned).toBe(false);
    expect(calls).toEqual([]);
  });

  it("strikes a fighter in its blade's path once per sweep, warning with a cone first", () => {
    const handler = route();
    const ship = { x: 180, y: 200 };
    const { context, calls } = recordingContext(ship);
    for (let t = 0; t < 30; t += frame) {
      handler.step(frame, { elapsed: 10 + t, untilBoss: 100 }, context);
      // Keep the fighter just under the Reaper, inside any sweep.
      ship.x = handler.reapers[0].sprite.x;
      ship.y = handler.reapers[0].sprite.y + 40;
    }
    const firstCone = calls.findIndex(([name]) => name === "ink.strokePoints");
    const firstStrike = calls.findIndex(([name]) => name === "fighterStruck");
    expect(firstCone).toBeGreaterThan(-1);
    expect(firstStrike).toBeGreaterThan(firstCone);
    expect(calls[firstStrike]).toEqual(["fighterStruck", "blade"]);
    // Each sweep strikes at most once: between any two strikes the Reaper aims again.
    const strikes = calls.flatMap(([name], i) => (name === "fighterStruck" ? [i] : []));
    for (const [n, at] of strikes.entries()) {
      if (n === 0) continue;
      const between = calls.slice(strikes[n - 1], at);
      expect(between.some(([name]) => name === "ink.strokePoints")).toBe(true);
    }
  });

  it("holds its fans while a feared Warden stays beside it", () => {
    const shotsOver30s = (feared: boolean) => {
      const handler = route();
      const fear: WardenFear = { x: 0, y: 0, strength: 0 };
      const { context, calls } = recordingContext({ x: 180, y: 400 }, fear);
      for (let t = 0; t < 30; t += frame) {
        const { sprite } = handler.reapers[0];
        // A Warden parked on the Reaper: it pushes nowhere in particular, but is always in range.
        Object.assign(fear, { x: sprite.x, y: sprite.y - 1, strength: feared ? 1 : 0 });
        handler.step(frame, { elapsed: 10 + t, untilBoss: 100 }, context);
      }
      return calls.filter(([name]) => name === "enemyShot").length;
    };
    // By default every attack is a blade; fans need blades off.
    const bladeEvery = reaperRules.bladeEvery;
    reaperRules.bladeEvery = 0;
    try {
      expect(shotsOver30s(false)).toBeGreaterThan(0);
      expect(shotsOver30s(true)).toBe(0);
    } finally {
      reaperRules.bladeEvery = bladeEvery;
    }
  });
});
