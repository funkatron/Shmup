import { afterEach, describe, expect, it, vi } from "vitest";
import type Phaser from "phaser";
import { superWardenRules } from "../super-warden";
import { BossHandler, bossKillScore, debriefReport, type BossContext, type FlightTally } from "./boss-handler";
import { recordingContext } from "./test-context";

type FakeInk = { cleared: number; clear(): FakeInk };
function fakeInk(): Phaser.GameObjects.Graphics & FakeInk {
  const ink: FakeInk = {
    cleared: 0,
    clear() {
      ink.cleared++;
      return ink;
    },
  };
  return ink as unknown as Phaser.GameObjects.Graphics & FakeInk;
}

type FakeBoss = { x: number; y: number; visible: boolean; texture: { key: string } };
function fakeBoss(texture = "warden"): Phaser.GameObjects.Image & FakeBoss {
  const boss = {
    x: 180,
    y: 120,
    visible: true,
    texture: { key: texture },
    setVisible(visible: boolean) {
      boss.visible = visible;
      return boss;
    },
    setTexture(key: string) {
      boss.texture = { key };
      return boss;
    },
  };
  return boss as unknown as Phaser.GameObjects.Image & FakeBoss;
}

function emptyTally(): FlightTally {
  return {
    chips: 0,
    hitsTaken: 0,
    terrainHits: 0,
    killsByClass: {},
    cannon: { fired: 0, hits: 0 },
    missiles: { fired: 0, hits: 0 },
    beams: { fired: 0, hits: 0 },
  };
}

/** A stand-in for the page's stage line and debrief panel, the only elements the debrief writes. */
function fakeDebriefPage() {
  const stage = { textContent: "" };
  const output = { textContent: "" };
  const report = { textContent: "" };
  const result = {
    hidden: true,
    querySelector: (selector: string) => (selector === "output" ? output : report),
  };
  const elements: Record<string, object> = { stage, result };
  vi.stubGlobal("document", { getElementById: (id: string) => elements[id] ?? null });
  return { stage, output, report, result };
}

function bossWith(hp: number, texture = "warden") {
  const handler = new BossHandler();
  handler.sprite = fakeBoss(texture);
  handler.meter = fakeInk();
  handler.beam = fakeInk();
  handler.hp = hp;
  const { context: shared, calls } = recordingContext();
  const pending: { ms: number; then: () => void }[] = [];
  const context: BossContext = {
    ...shared,
    demo: false,
    score: 0,
    stats: emptyTally(),
    cue: (kind) => calls.push(["cue", kind]),
    burst: (x, y) => calls.push(["burst", x, y]),
    clearField: () => calls.push(["clearField"]),
    after: (ms, then) => {
      calls.push(["after", ms]);
      pending.push({ ms, then });
    },
  };
  return { handler, sprite: handler.sprite, context, calls, pending };
}

const fullHp = superWardenRules.hp;

describe("boss handler", () => {
  it("owns only the Super Warden's sprite", () => {
    const { handler, sprite } = bossWith(fullHp);
    expect(handler.owns(sprite)).toBe(true);
    expect(handler.owns(fakeBoss())).toBe(false);
  });

  it("flashes the whole hull while less than a quarter is lost", () => {
    const { handler, sprite, context, calls } = bossWith(fullHp);
    handler.hit(sprite, 1, context);
    expect(handler.hp).toBe(fullHp - 1);
    expect(calls).toEqual([["flashHull", sprite, "warden"]]);
  });

  it("cracks the hull with its cue and a growl on losing a quarter", () => {
    const { handler, sprite, context, calls } = bossWith(fullHp);
    handler.hit(sprite, Math.ceil(fullHp / 4), context);
    expect(sprite.texture.key).toBe("warden-cracked");
    expect(calls).toEqual([
      ["cue", "wingCrack"],
      ["cue", "superGrowl"],
      ["flashHull", sprite, "warden-cracked"],
    ]);
  });

  it("does not repeat the cue when its flash texture is showing the same stage", () => {
    const { handler, sprite, context, calls } = bossWith(Math.floor(fullHp / 2), "warden-breached-flash");
    handler.hit(sprite, 1, context);
    expect(calls).toEqual([["flashHull", sprite, "warden-breached"]]);
  });

  it("is downed at zero: scores, counts a Warden, clears the field and schedules the debrief", () => {
    const { handler, sprite, context, calls, pending } = bossWith(3);
    handler.hit(sprite, 5, context);
    expect(sprite.visible).toBe(false);
    expect(handler.meter).toMatchObject({ cleared: 1 });
    expect(handler.beam).toMatchObject({ cleared: 1 });
    expect(calls).toEqual([
      ["addScore", bossKillScore],
      ["countWarden"],
      ["explode", 180, 120, "carrier", "boss"],
      ["burst", 149, 120],
      ["burst", 211, 120],
      ["clearField"],
      ["after", 5220],
    ]);
    expect(pending).toHaveLength(1);
  });

  it("ignores a sprite it does not own", () => {
    const { handler, context, calls } = bossWith(fullHp);
    handler.hit(fakeBoss(), 5, context);
    expect(handler.hp).toBe(fullHp);
    expect(calls).toEqual([]);
  });
});

describe("boss defeat, once the detonation has finished", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("restarts the attract demo instead of showing the debrief", () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { reload });
    const page = fakeDebriefPage();
    const { handler, sprite, context, pending } = bossWith(1);
    handler.hit(sprite, 1, { ...context, demo: true });
    pending.shift()!.then();
    expect(reload).toHaveBeenCalledOnce();
    expect(page.result.hidden).toBe(true);
    expect(pending).toEqual([]);
  });

  it("shows the score and types out the debrief report", () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { reload });
    const page = fakeDebriefPage();
    const { handler, sprite, context, calls, pending } = bossWith(1);
    const stats = emptyTally();
    stats.killsByClass = { boss: 1 };
    handler.hit(sprite, 1, { ...context, score: 10000, stats });
    pending.shift()!.then();
    expect(reload).not.toHaveBeenCalled();
    expect(page.stage.textContent).toBe("MERIDIAN CLEAR");
    expect(page.result.hidden).toBe(false);
    expect(page.output.textContent).toBe("010000");
    const report = debriefReport(stats);
    expect(page.report.textContent).toBe(report.slice(0, 6));
    const typing = calls.length;
    while (pending.length) pending.shift()!.then();
    expect(page.report.textContent).toBe(report);
    // One step every 20 ms after the first, six characters a step, until the report is shown.
    const steps = calls.slice(typing - 1);
    expect(steps.every(([name, ms]) => name === "after" && ms === 20)).toBe(true);
    expect(steps).toHaveLength(Math.ceil(report.length / 6) - 1);
  });
});

describe("debrief report", () => {
  it("lists kills by class, weapon accuracy, and the other tallies", () => {
    const tally = emptyTally();
    tally.killsByClass = { scout: 12, boss: 1 };
    tally.cannon = { fired: 200, hits: 50 };
    tally.chips = 3;
    const lines = debriefReport(tally).split("\n");
    expect(lines[0]).toBe("ENEMIES DESTROYED");
    expect(lines).toContain("scout       12");
    expect(lines).toContain("raider      0");
    expect(lines).toContain("boss        1");
    expect(lines).toContain("cannon      50/200 (25%)");
    expect(lines).toContain("missiles    0/0");
    expect(lines).toContain("Power-ups   3");
    expect(lines.at(-1)).toBe("Terrain hits 0");
  });
});
