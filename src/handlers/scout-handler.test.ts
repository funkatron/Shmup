import { afterEach, describe, expect, it } from "vitest";
import { playfieldWidth } from "../resolution";
import { scoutExitProgress, scoutPosition, scoutProgress, scoutRules } from "../scout";
import { loopRules, scoutPathPlace, spiralRules, stationDiveTime, stationRules } from "../scout-paths";
import { ScoutHandler, scoutKillScore } from "./scout-handler";
import { fakeSprite, recordingContext } from "./test-context";

function flight() {
  const handler = new ScoutHandler();
  const sprite = fakeSprite(40, 150);
  handler.scouts = [{ set: "sweep", entry: 0, fromRight: false, leader: true, altitude: 150, sprite, down: false }];
  return { handler, sprite };
}

describe("scout handler", () => {
  it("owns only its flights' sprites", () => {
    const { handler, sprite } = flight();
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("downs a scout with any hit: marks it down, hides it, scores and explodes where it was", () => {
    const { handler, sprite } = flight();
    const { context, calls } = recordingContext();
    handler.hit(sprite, 0.25, context);
    expect(handler.scouts[0].down).toBe(true);
    expect(sprite.visible).toBe(false);
    expect(calls).toEqual([
      ["addScore", scoutKillScore],
      ["invalidateTarget", sprite],
      ["explode", 40, 150, "scout"],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = flight();
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.scouts[0].down).toBe(false);
    expect(calls).toEqual([]);
  });
});

describe("scout frame step", () => {
  const shipped = { ...scoutRules };
  afterEach(() => void Object.assign(scoutRules, shipped));
  const speed = 1;
  const course = { bend: 0, arcs: 1, depth: 0 };
  const contact = (() => undefined) as never;
  const frame = (waveTime: number, lastWaveTime: number, overrides = {}) => ({
    newWave: false,
    waveTime,
    lastWaveTime,
    roster: "sweep" as const,
    mirrored: false,
    course,
    contact,
    ...overrides,
  });

  function formation() {
    const handler = new ScoutHandler(speed);
    const leader = fakeSprite();
    const wing = fakeSprite();
    leader.setVisible(false);
    wing.setVisible(false);
    handler.scouts = [
      { set: "sweep", entry: 0, fromRight: false, leader: true, altitude: 0, sprite: leader, down: false },
      { set: "sweep", entry: 0.5, fromRight: false, leader: false, altitude: 0, sprite: wing, down: false },
    ];
    return { handler, leader, wing };
  }

  /** Starts the set's wave, as the scene does when a pass that rosters it begins. */
  const begin = (handler: ScoutHandler, overrides = {}) =>
    handler.step(frame(0, 0, { newWave: true, ...overrides }), recordingContext().context);

  it("starts a new wave with every scout of the set untargeted and able to fly", () => {
    const { handler, leader, wing } = formation();
    handler.scouts[0].down = true;
    const { context, calls } = recordingContext();
    handler.step(frame(0, 5, { newWave: true }), context);
    expect(handler.scouts.every((s) => !s.down)).toBe(true);
    expect(calls.filter((c) => c[0] === "invalidateTarget")).toEqual([
      ["invalidateTarget", leader],
      ["invalidateTarget", wing],
    ]);
  });

  it("flies only the scouts that have entered, from their entry point", () => {
    const { handler, leader, wing } = formation();
    begin(handler);
    const { context, calls } = recordingContext();
    handler.step(frame(0.25, 0), context);
    expect(leader.visible).toBe(true);
    expect(wing.visible).toBe(false);
    const { x, y } = scoutPosition(scoutProgress(0.25 * speed, false), false, course);
    expect(calls).toEqual([["moveEnemy", leader, expect.objectContaining({ x, y }), false, contact]]);
  });

  it("keeps a set that has not set out hidden", () => {
    const { handler, leader } = formation();
    const { context, calls } = recordingContext();
    handler.step(frame(1, 0.9, { roster: "none" }), context);
    expect(leader.visible).toBe(false);
    expect(calls).toEqual([]);
  });

  // A pass that sends another set, or none, must not take the last pass's scouts off the screen.
  it("flies a set out on its own clock after the roster has moved on", () => {
    const { handler, leader } = formation();
    begin(handler);
    const { context, calls } = recordingContext();
    handler.step(frame(0.25, 0, { roster: "none" }), context);
    handler.step(frame(0.1, 9.9, { newWave: true, roster: "ring" }), context);
    expect(leader.visible).toBe(true);
    const { x } = scoutPosition(scoutProgress(0.35 * speed, false), false, course);
    expect((calls.at(-1)![2] as { x: number }).x).toBeCloseTo(x);
  });

  it("reflects a mirrored wave's course and faces the other way", () => {
    const { handler, leader } = formation();
    begin(handler, { mirrored: true });
    const { context, calls } = recordingContext();
    handler.step(frame(0.25, 0), context);
    const { x } = scoutPosition(scoutProgress(0.25 * speed, false), false, course);
    expect(leader.flipX).toBe(true);
    expect((calls[0][2] as { x: number }).x).toBeCloseTo(playfieldWidth - x);
  });

  it("hides a scout once it has crossed the screen", () => {
    const { handler, leader } = formation();
    begin(handler);
    const across = (scoutExitProgress + 20 - scoutProgress(0, false)) / scoutRules.rateLeft;
    handler.step(frame(across, 0), recordingContext().context);
    expect(leader.visible).toBe(false);
  });

  it("marks a scout the terrain struck as down for the rest of the wave", () => {
    const { handler, leader } = formation();
    begin(handler);
    const { context } = recordingContext();
    context.moveEnemy = (actor) => void actor.setVisible(false);
    handler.step(frame(0.25, 0), context);
    expect(handler.scouts[0].down).toBe(true);
    handler.step(frame(0.3, 0.25), recordingContext().context);
    expect(leader.visible).toBe(false);
  });

  // Edward, 2026-12-29: "I turned off scouts firing."
  it("fires nothing as the game ships, whenever its leader would", () => {
    scoutRules.fanDelay = 2;
    expect(scoutRules.fanShots).toBe(0);
    const { handler } = formation();
    begin(handler);
    const { context, calls } = recordingContext({ x: 180, y: 600 });
    handler.step(frame(scoutRules.fanDelay - 0.02, 0), context);
    handler.step(frame(scoutRules.fanDelay, scoutRules.fanDelay - 0.02), context);
    expect(calls.filter((c) => c[0] === "enemyShot" || c[0] === "playIncoming")).toEqual([]);
  });

  it("has the leader fire one fan as it passes its delay, with one sound, when Tune gives it shots", () => {
    Object.assign(scoutRules, { fanDelay: 2, fanShots: 1 });
    const { handler } = formation();
    begin(handler);
    const { context, calls } = recordingContext({ x: 180, y: 600 });
    handler.step(frame(scoutRules.fanDelay - 0.02, 0), context);
    calls.length = 0;
    handler.step(frame(scoutRules.fanDelay, scoutRules.fanDelay - 0.02), context);
    const fired = calls.filter((c) => c[0] !== "moveEnemy").map((c) => c[0]);
    expect(fired).toEqual(["playIncoming", ...Array(scoutRules.fanShots).fill("enemyShot")]);
    calls.length = 0;
    handler.step(frame(scoutRules.fanDelay + 0.02, scoutRules.fanDelay), context);
    expect(calls.filter((c) => c[0] === "enemyShot")).toEqual([]);
  });

  it("holds the fan when the fighter is too close to escape it", () => {
    Object.assign(scoutRules, { fanDelay: 2, fanShots: 1 });
    const { handler } = formation();
    begin(handler);
    const at = scoutPosition(scoutProgress(scoutRules.fanDelay * speed, false), false, course);
    const { context, calls } = recordingContext({ x: at.x, y: at.y + scoutRules.safe / 2 });
    context.moveEnemy = (actor, to) => void actor.setPosition(to.x, to.y);
    handler.step(frame(scoutRules.fanDelay - 0.02, 0), context);
    handler.step(frame(scoutRules.fanDelay, scoutRules.fanDelay - 0.02), context);
    expect(calls.filter((c) => c[0] === "enemyShot" || c[0] === "playIncoming")).toEqual([]);
  });
});

// Edward, 2026-12-29: scouts "should vary movement more ... Take some inspiration from galaga and Gyruss".
describe("a scout on a path of its own", () => {
  const course = { bend: 0, arcs: 1, depth: 0 };
  const contact = (() => undefined) as never;
  const slot = { index: 0, count: 1, lag: 0, row: 0, last: 0 };
  const frame = (waveTime: number, lastWaveTime: number, overrides = {}) => ({
    newWave: false,
    waveTime,
    lastWaveTime,
    roster: "ranks" as const,
    mirrored: false,
    course,
    contact,
    ...overrides,
  });
  function one(path: "station" | "loop" | "spiral", fromRight = false) {
    const handler = new ScoutHandler(1);
    const sprite = fakeSprite();
    sprite.setVisible(false).setScale(0.5);
    handler.scouts = [
      { set: "ranks", entry: 0, fromRight, leader: false, altitude: 0, sprite, down: false, path, slot },
    ];
    handler.step(frame(0, 0, { newWave: true }), recordingContext().context);
    return { handler, sprite, scout: handler.scouts[0] };
  }
  const placed = (calls: unknown[][]) =>
    calls.filter((c) => c[0] === "moveEnemy").at(-1)![2] as { x: number; y: number };

  it("turns its nose along its flight, and is flipped for a flight from the right", () => {
    const left = one("loop");
    const right = one("loop", true);
    const a = recordingContext();
    const b = recordingContext();
    left.handler.step(frame(1, 0), a.context);
    right.handler.step(frame(1, 0), b.context);
    const there = scoutPathPlace("loop", 1, slot);
    expect(placed(a.calls)).toMatchObject({ x: there.x, y: there.y });
    expect(placed(b.calls).x).toBeCloseTo(playfieldWidth - there.x);
    expect(left.sprite.rotation).toBeCloseTo(there.heading!);
    expect(Math.cos(right.sprite.rotation)).toBeCloseTo(-Math.cos(there.heading!));
    expect(left.sprite.flipX).toBe(false);
  });

  it("aims its dive from station at where the fighter is as it leaves its place, and holds that aim", () => {
    const { handler, scout } = one("station");
    const dives = stationDiveTime(slot);
    handler.step(frame(dives - 0.1, 0), recordingContext({ x: 40, y: 400 }).context);
    expect(scout.target).toBeUndefined();
    handler.step(frame(dives + 0.1, dives - 0.1), recordingContext({ x: 300, y: 400 }).context);
    expect(scout.target).toBe(300);
    const late = recordingContext({ x: 20, y: 400 });
    handler.step(frame(dives + stationRules.dive - 0.05, dives + 0.1), late.context);
    expect(scout.target).toBe(300);
    expect(Math.abs(placed(late.calls).x - 300)).toBeLessThan(10);
    expect(placed(late.calls).y).toBeGreaterThan(480);
  });

  it("aims a new wave's dive afresh", () => {
    const { handler, scout } = one("station");
    handler.step(frame(stationDiveTime(slot) + 0.1, 0), recordingContext({ x: 300, y: 400 }).context);
    handler.step(frame(0, 9, { newWave: true }), recordingContext().context);
    expect(scout.target).toBeUndefined();
  });

  it("draws a spiral small far out and full size on the ring, and a later wave full size again", () => {
    const { handler, sprite } = one("spiral");
    handler.step(frame(0.1, 0), recordingContext().context);
    expect(sprite.scaleX).toBeLessThan(0.5 * 0.7);
    handler.step(frame(spiralRules.inward + 0.5, 0.1), recordingContext().context);
    expect(sprite.scaleX).toBeCloseTo(0.5);
  });

  it("is gone for good once its path ends", () => {
    const { handler, sprite } = one("loop");
    handler.step(frame(loopRules.seconds + 0.1, 0), recordingContext().context);
    expect(sprite.visible).toBe(false);
    handler.step(frame(loopRules.seconds + 0.2, loopRules.seconds + 0.1), recordingContext().context);
    expect(sprite.visible).toBe(false);
  });
});
