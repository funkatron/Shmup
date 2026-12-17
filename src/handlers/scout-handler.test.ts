import { describe, expect, it } from "vitest";
import { playfieldWidth } from "../resolution";
import { scoutExitProgress, scoutPosition, scoutProgress, scoutRules } from "../scout";
import { ScoutHandler, scoutKillScore } from "./scout-handler";
import { fakeSprite, recordingContext } from "./test-context";

function flight() {
  const handler = new ScoutHandler();
  const sprite = fakeSprite(40, 150);
  handler.scouts = [{ set: "full", entry: 0, fromRight: false, leader: true, altitude: 150, sprite, down: false }];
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
  const speed = 1;
  const course = { bend: 0, arcs: 1, depth: 0 };
  const contact = (() => undefined) as never;
  const frame = (waveTime: number, lastWaveTime: number, overrides = {}) => ({
    newWave: false,
    waveTime,
    lastWaveTime,
    roster: "full" as const,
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
      { set: "full", entry: 0, fromRight: false, leader: true, altitude: 0, sprite: leader, down: false },
      { set: "full", entry: 0.5, fromRight: false, leader: false, altitude: 0, sprite: wing, down: false },
    ];
    return { handler, leader, wing };
  }

  it("starts a new wave with every scout untargeted and able to fly", () => {
    const { handler, leader, wing } = formation();
    handler.scouts[0].down = true;
    const { context, calls } = recordingContext();
    handler.step(frame(0, 5, { newWave: true, roster: "none" }), context);
    expect(handler.scouts.every((s) => !s.down)).toBe(true);
    expect(calls).toEqual([
      ["invalidateTarget", leader],
      ["invalidateTarget", wing],
    ]);
  });

  it("flies only the rostered set's scouts that have entered, from their entry point", () => {
    const { handler, leader, wing } = formation();
    const { context, calls } = recordingContext();
    handler.step(frame(0.25, 0.2), context);
    expect(leader.visible).toBe(true);
    expect(wing.visible).toBe(false);
    const { x, y } = scoutPosition(scoutProgress(0.25 * speed, false), false, course);
    expect(calls).toEqual([["moveEnemy", leader, { x, y }, true, contact]]);
  });

  it("keeps another set's scouts hidden", () => {
    const { handler, leader } = formation();
    const { context, calls } = recordingContext();
    handler.step(frame(1, 0.9, { roster: "none" }), context);
    expect(leader.visible).toBe(false);
    expect(calls).toEqual([]);
  });

  it("reflects a mirrored wave's course and faces the other way", () => {
    const { handler, leader } = formation();
    const { context, calls } = recordingContext();
    handler.step(frame(0.25, 0.2, { mirrored: true }), context);
    const { x } = scoutPosition(scoutProgress(0.25 * speed, false), false, course);
    expect(leader.flipX).toBe(true);
    expect((calls[0][2] as { x: number }).x).toBeCloseTo(playfieldWidth - x);
  });

  it("hides a scout once it has crossed the screen", () => {
    const { handler, leader } = formation();
    const { context } = recordingContext();
    const across = (scoutExitProgress + 20 - scoutProgress(0, false)) / scoutRules.rateLeft;
    handler.step(frame(across, across - 0.1), context);
    expect(leader.visible).toBe(false);
  });

  it("marks a scout the terrain struck as down for the rest of the wave", () => {
    const { handler, leader } = formation();
    const { context } = recordingContext();
    context.moveEnemy = (actor) => void actor.setVisible(false);
    handler.step(frame(0.25, 0.2), context);
    expect(handler.scouts[0].down).toBe(true);
    handler.step(frame(0.3, 0.25), recordingContext().context);
    expect(leader.visible).toBe(false);
  });

  it("has the leader fire one fan as it passes its delay, with one sound", () => {
    const { handler } = formation();
    const { context, calls } = recordingContext({ x: 180, y: 600 });
    handler.step(frame(scoutRules.fanDelay, scoutRules.fanDelay - 0.02), context);
    const fired = calls.filter((c) => c[0] !== "moveEnemy").map((c) => c[0]);
    expect(fired).toEqual(["playIncoming", ...Array(scoutRules.fanShots).fill("enemyShot")]);
    calls.length = 0;
    handler.step(frame(scoutRules.fanDelay + 0.02, scoutRules.fanDelay), context);
    expect(calls.filter((c) => c[0] === "enemyShot")).toEqual([]);
  });

  it("holds the fan when the fighter is too close to escape it", () => {
    const { handler } = formation();
    const at = scoutPosition(scoutProgress(scoutRules.fanDelay * speed, false), false, course);
    const { context, calls } = recordingContext({ x: at.x, y: at.y + scoutRules.safe / 2 });
    context.moveEnemy = (actor, to) => void actor.setPosition(to.x, to.y);
    handler.step(frame(scoutRules.fanDelay, scoutRules.fanDelay - 0.02), context);
    expect(calls.filter((c) => c[0] === "enemyShot" || c[0] === "playIncoming")).toEqual([]);
  });
});
