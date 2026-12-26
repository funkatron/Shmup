import { afterEach, describe, expect, it, vi } from "vitest";
import type Phaser from "phaser";
import { superWardenRules } from "../super-warden";
import {
  BossHandler,
  bossKillScore,
  debriefReport,
  type BossContext,
  type FlightTally,
  bossMeter,
} from "./boss-handler";
import { arcadeDisplay } from "../arcade-display";
import { fakeSprite, recordingContext } from "./test-context";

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
    hitsByDistrict: {},
    killsByClass: {},
    cannon: { fired: 0, hits: 0 },
    missiles: { fired: 0, hits: 0 },
    beams: { fired: 0, hits: 0 },
  };
}

/** A stand-in for the page's debrief panel, the only element the debrief writes. */
function fakeDebriefPage() {
  const output = { textContent: "" };
  const report = { textContent: "" };
  const again = { href: "./", focus: vi.fn() };
  const parts: Record<string, object> = { output, pre: report, a: again };
  const result = {
    hidden: true,
    dataset: {} as Record<string, string>,
    querySelector: (selector: string) => parts[selector],
  };
  const elements: Record<string, object> = { result };
  vi.stubGlobal("document", { getElementById: (id: string) => elements[id] ?? null });
  return { output, report, result, again };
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
    clearSky: () => calls.push(["clearSky"]),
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
    vi.stubGlobal("location", { reload, search: "?loadout=max&encounter=boss" });
    const page = fakeDebriefPage();
    const { handler, sprite, context, calls, pending } = bossWith(1);
    const stats = emptyTally();
    stats.killsByClass = { boss: 1 };
    handler.hit(sprite, 1, { ...context, score: 10000, stats });
    pending.shift()!.then();
    expect(reload).not.toHaveBeenCalled();
    expect(page.result.hidden).toBe(false);
    // Fly again keeps the playtest settings, and takes focus so Enter follows it.
    expect(page.again.href).toBe("./?loadout=max&encounter=boss");
    expect(page.again.focus).toHaveBeenCalledOnce();
    expect(page.output.textContent).toBe("010000");
    const report = debriefReport(stats);
    expect(page.report.textContent).toBe(report.slice(0, 6));
    const typing = calls.length;
    // The controller may not leave the debrief until the report has been typed out.
    expect(page.result.dataset.typed).toBeUndefined();
    while (pending.length) pending.shift()!.then();
    expect(page.report.textContent).toBe(report);
    expect(page.result.dataset.typed).toBe("true");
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

  it("lists the hits taken in each district flown, in route order, and leaves out the rest", () => {
    const tally = emptyTally();
    tally.hitsByDistrict = { "SUPER WARDEN": 2, "Crown Gate": 7, "Neon Port": 1 };
    const lines = debriefReport(tally).split("\n");
    expect(lines.slice(-5)).toEqual(["", "HITS BY DISTRICT", "Neon Port     1", "Crown Gate    7", "SUPER WARDEN  2"]);
  });
});

describe("boss frame step", () => {
  /** A Graphics stand-in that records each drawing call as "<name>.<method>" and chains. */
  function recordingInk(name: string, calls: unknown[][]) {
    const ink: Phaser.GameObjects.Graphics = new Proxy({} as Phaser.GameObjects.Graphics, {
      get:
        (_, method) =>
        (...args: unknown[]) => {
          calls.push([name + "." + String(method), ...args]);
          return ink;
        },
    });
    return ink;
  }

  function arena(ship = { x: 180, y: 400 }) {
    const handler = new BossHandler();
    const { context: shared, calls } = recordingContext(ship);
    handler.sprite = fakeSprite();
    handler.sprite.setVisible(false);
    handler.meter = recordingInk("meter", calls);
    handler.beam = recordingInk("beam", calls);
    handler.reset();
    const context: BossContext = {
      ...shared,
      demo: false,
      score: 0,
      stats: emptyTally(),
      burst: (x, y) => calls.push(["burst", x, y]),
      clearField: () => calls.push(["clearField"]),
      after: (ms) => calls.push(["after", ms]),
      clearSky: () => calls.push(["clearSky"]),
    };
    return { handler, sprite: handler.sprite as ReturnType<typeof fakeSprite>, context, calls };
  }

  const named = (calls: unknown[][], name: string) => calls.filter((c) => c[0] === name);

  it("arrives at full strength with a growl, clearing the sky, the first frame it is due", () => {
    const { handler, sprite, context, calls } = arena();
    handler.hp = 0;
    handler.step(0.016, context);
    expect(sprite.visible).toBe(true);
    expect(sprite.texture).toBe("warden");
    expect(handler.hp).toBe(fullHp);
    expect(calls.slice(0, 2)).toEqual([["cue", "superGrowl"], ["clearSky"]]);
  });

  it("does not arrive again while it is on screen", () => {
    const { handler, context, calls } = arena();
    handler.step(0.016, context);
    calls.length = 0;
    handler.step(0.016, context);
    expect(named(calls, "clearSky")).toEqual([]);
    expect(named(calls, "cue")).toEqual([]);
  });

  it("draws its meter at its share of health, hotter in the last stage", () => {
    const { handler, context, calls } = arena();
    handler.step(0.016, context);
    handler.hp = fullHp / 4;
    calls.length = 0;
    handler.step(0.016, context);
    const [back, fill] = named(calls, "meter.fillRect");
    expect(back[3]).toBe(bossMeter.width);
    expect(fill[3]).toBeCloseTo(bossMeter.width / 4);
    expect(named(calls, "meter.fillStyle")[1]).toEqual(["meter.fillStyle", 0xff6948, 1]);
  });

  it("keeps its meter clear of the arcade display, which is drawn over everything", () => {
    // It sat behind the score until Edward could not find it (2026-12-26).
    expect(bossMeter.y).toBeGreaterThan(arcadeDisplay.band.height);
    const notice = arcadeDisplay.band.height + arcadeDisplay.notice.drop;
    expect(bossMeter.y + bossMeter.height).toBeLessThan(notice);
  });

  it("charges, then fires its first fan with one sound after the opening pause", () => {
    const { handler, context, calls } = arena();
    handler.step(0.016, context);
    calls.length = 0;
    handler.step(superWardenRules.firstShot, context);
    const events = calls
      .filter((c) => c[0] === "cue" || c[0] === "playIncoming" || c[0] === "enemyShot")
      .map((c) => (c[0] === "cue" ? c[1] : c[0]));
    expect(events).toEqual(["charge", ...Array(superWardenRules.shots).fill("enemyShot"), "playIncoming"]);
    expect(named(calls, "enemyShot")).toHaveLength(superWardenRules.shots);
    expect(named(calls, "meter.lineBetween")).toHaveLength(superWardenRules.shots);
  });

  function sweeping(ship: { x: number; y: number }) {
    const fixture = arena(ship);
    fixture.handler.step(0.016, fixture.context);
    const middle = superWardenRules.beamAim + superWardenRules.beamSweep / 2;
    Object.assign(fixture.handler.state, { beamStarted: 0, age: middle - 0.01, aim: Math.PI / 2 });
    fixture.calls.length = 0;
    return fixture;
  }

  it("strikes a fighter under its sweeping beam once per beam", () => {
    const { handler, context, calls } = sweeping({ x: 180, y: 400 });
    handler.step(0.005, context);
    handler.step(0.005, context);
    expect(named(calls, "fighterStruck")).toEqual([["fighterStruck", "beam"]]);
    expect(named(calls, "beam.fillPoints").length).toBeGreaterThan(0);
  });

  it("spares a fighter clear of its beam", () => {
    const { handler, context, calls } = sweeping({ x: 0, y: 130 });
    handler.step(0.005, context);
    expect(named(calls, "fighterStruck")).toEqual([]);
  });

  it("starts a flight with a fresh fight ahead", () => {
    const { handler, context } = arena();
    handler.step(superWardenRules.firstShot, context);
    handler.reset();
    expect(handler.state.age).toBe(0);
    expect(handler.state.salvo).toBe(0);
  });
});
