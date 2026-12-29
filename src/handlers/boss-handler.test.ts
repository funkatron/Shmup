import { afterEach, describe, expect, it, vi } from "vitest";
import type { CruiseCourse } from "../cruise-missile";
import type Phaser from "phaser";
import { superWardenEntrySeconds, superWardenRules } from "../super-warden";
import {
  BossHandler,
  bossKillScore,
  debriefReport,
  hideDebrief,
  showDebrief,
  type BossContext,
  type DebriefContext,
  type FlightTally,
  bossMeter,
} from "./boss-handler";
import { arcadeDisplay } from "../arcade-display";
import { fakeSprite, recordingContext } from "./test-context";

type FakeInk = { cleared: number; clear(): FakeInk; setVisible(): FakeInk };
function fakeInk(): Phaser.GameObjects.Graphics & FakeInk {
  const ink: FakeInk = {
    cleared: 0,
    clear() {
      ink.cleared++;
      return ink;
    },
    setVisible: () => ink,
  };
  return ink as unknown as Phaser.GameObjects.Graphics & FakeInk;
}

type FakeBoss = { x: number; y: number; visible: boolean; texture: { key: string } };
function fakeBoss(texture = "super-warden"): Phaser.GameObjects.Image & FakeBoss {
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
  const title = { textContent: "" };
  const again = { href: "./", textContent: "", focus: vi.fn() };
  const resume = { hidden: true, focus: vi.fn() };
  const parts: Record<string, object> = {
    output,
    pre: report,
    strong: title,
    "#again": again,
    "#continue": resume,
  };
  const result = {
    hidden: true,
    dataset: {} as Record<string, string>,
    querySelector: (selector: string) => parts[selector],
  };
  const elements: Record<string, object> = { result };
  vi.stubGlobal("document", { getElementById: (id: string) => elements[id] ?? null });
  return { output, report, result, title, again, resume };
}

function bossWith(hp: number, texture = "super-warden") {
  const handler = new BossHandler();
  handler.sprite = fakeBoss(texture);
  handler.meter = fakeInk();
  handler.beam = fakeInk();
  handler.parts = fakeInk();
  handler.hp = hp;
  handler.state.age = superWardenEntrySeconds;
  const { context: shared, calls } = recordingContext();
  const context: BossContext = {
    ...shared,
    cue: (kind) => calls.push(["cue", kind]),
    burst: (x, y) => calls.push(["burst", x, y]),
    endRun: (kind) => calls.push(["endRun", kind]),
    clearSky: () => calls.push(["clearSky"]),
  };
  return { handler, sprite: handler.sprite, context, calls };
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
    expect(calls).toEqual([["flashHull", sprite, "super-warden"]]);
  });

  it("cracks the hull with its cue and a growl on losing a quarter", () => {
    const { handler, sprite, context, calls } = bossWith(fullHp);
    handler.hit(sprite, Math.ceil(fullHp / 4), context);
    expect(sprite.texture.key).toBe("super-warden-cracked");
    expect(calls).toEqual([
      ["cue", "wingCrack"],
      ["cue", "superGrowl"],
      ["flashHull", sprite, "super-warden-cracked"],
    ]);
  });

  it("does not repeat the cue when its flash texture is showing the same stage", () => {
    const { handler, sprite, context, calls } = bossWith(Math.floor(fullHp / 2), "super-warden-breached-flash");
    handler.hit(sprite, 1, context);
    expect(calls).toEqual([["flashHull", sprite, "super-warden-breached"]]);
  });

  it("is downed at zero: scores, counts a Warden, and ends the run in a clear", () => {
    const { handler, sprite, context, calls } = bossWith(3);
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
      ["endRun", "cleared"],
    ]);
  });

  it("shows a hit while it drops in, but takes no damage until it is in place", () => {
    const { handler, sprite, context, calls } = bossWith(fullHp);
    handler.state.age = 1;
    handler.hit(sprite, 400, context);
    expect(handler.hp).toBe(fullHp);
    expect(calls).toEqual([["flashHull", sprite, "super-warden"]]);
    handler.state.age = 1.9;
    handler.hit(sprite, 400, context);
    expect(handler.hp).toBe(fullHp - 400);
  });

  it("ignores a sprite it does not own", () => {
    const { handler, context, calls } = bossWith(fullHp);
    handler.hit(fakeBoss(), 5, context);
    expect(handler.hp).toBe(fullHp);
    expect(calls).toEqual([]);
  });
});

describe("the debrief", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** Opens the debrief on a stand-in page; `finish` types the report out. */
  function open(kind: "cleared" | "lost", mayContinue: boolean, over: Partial<DebriefContext> = {}) {
    vi.stubGlobal("location", { search: "?loadout=max&encounter=boss" });
    const page = fakeDebriefPage();
    const pending: { ms: number; then: () => void }[] = [];
    const context: DebriefContext = {
      score: 0,
      stats: emptyTally(),
      continuesUsed: 0,
      lifeBonus: 0,
      after: (ms, then) => pending.push({ ms, then }),
      ...over,
    };
    showDebrief(context, kind, mayContinue);
    const finish = () => {
      while (pending.length) pending.shift()!.then();
    };
    return { ...page, pending, finish };
  }

  it("shows the score and types out the report before the controller may leave it", () => {
    const stats = { ...emptyTally(), killsByClass: { boss: 1 } };
    const page = open("cleared", true, { score: 10000, stats });
    expect(page.result.hidden).toBe(false);
    expect(page.output.textContent).toBe("010000");
    const report = debriefReport(stats);
    expect(page.report.textContent).toBe(report.slice(0, 6));
    expect(page.result.dataset.typed).toBeUndefined();
    page.finish();
    expect(page.report.textContent).toBe(report);
    expect(page.result.dataset.typed).toBe("true");
  });

  it("on a clear offers only to fly again, with the settings the flight was opened with", () => {
    const { title, again, resume } = open("cleared", true);
    expect(title.textContent).toBe("GLASS MERIDIAN CLEAR");
    expect(again).toMatchObject({ href: "./?loadout=max&encounter=boss", textContent: "Fly again" });
    expect(again.focus).toHaveBeenCalledOnce();
    expect(resume.hidden).toBe(true);
  });

  it("on a loss offers to continue first, then to start over", () => {
    const { title, again, resume } = open("lost", true);
    expect(title.textContent).toBe("GAME OVER");
    expect(resume.hidden).toBe(false);
    expect(resume.focus).toHaveBeenCalledOnce();
    expect(again).toMatchObject({ href: "./?loadout=max&encounter=boss", textContent: "Start over" });
  });

  it("on a loss with no continues left offers only to start over", () => {
    const { again, resume } = open("lost", false);
    expect(resume.hidden).toBe(true);
    expect(again.focus).toHaveBeenCalledOnce();
  });

  it("can be put away and opened again as new", () => {
    const { result, report, finish } = open("lost", true);
    finish();
    hideDebrief();
    expect(result.hidden).toBe(true);
    expect(result.dataset.typed).toBeUndefined();
    expect(report.textContent).toBe("");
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

  it("lists the life bonus, when there is one", () => {
    expect(debriefReport(emptyTally())).not.toContain("Life bonus");
    expect(debriefReport(emptyTally(), 0, 15000).split("\n")).toContain("Life bonus  15000");
  });

  it("lists the continues used, once there are any", () => {
    expect(debriefReport(emptyTally())).not.toContain("Continues");
    expect(debriefReport(emptyTally(), 2).split("\n")).toContain("Continues   2");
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
    // Phaser keeps the texture's name on the texture.
    handler.sprite.setTexture = (key: string) => Object.assign(handler.sprite, { texture: { key } });
    handler.meter = recordingInk("meter", calls);
    handler.beam = recordingInk("beam", calls);
    handler.parts = recordingInk("parts", calls);
    handler.reset();
    const context: BossContext = {
      ...shared,
      burst: (x, y) => calls.push(["burst", x, y]),
      endRun: (kind) => calls.push(["endRun", kind]),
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
    expect(sprite.texture).toEqual({ key: "super-warden" });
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

  it("launches its curtain as cruise missiles straight down, and keeps its fans as rounds", () => {
    const { handler, context, calls } = arena();
    // It arrives at full strength on its first frame; then it is worn down to where curtains join.
    handler.step(0.016, context);
    handler.hp = (fullHp * superWardenRules.stage2) / 100 - 1;
    for (let t = 0; t < 30 && !named(calls, "cruiseMissile").length; t += 0.05) handler.step(0.05, context);
    const missiles = named(calls, "cruiseMissile") as [string, number, number, number, number, CruiseCourse][];
    expect(missiles).toHaveLength(superWardenRules.shots);
    for (const [, , , vx, vy] of missiles) {
      expect(vx).toBeCloseTo(0);
      expect(vy).toBeCloseTo(superWardenRules.shotSpeed);
    }
    expect(new Set(missiles.map(([, x]) => Math.round(x))).size).toBe(superWardenRules.shots);
    // Each leaves a tube of a pod on its shoulders (Edward, 2026-12-29).
    for (const [, , , , , { tube }] of missiles) expect(Math.abs(tube!.x - handler.sprite.x)).toBeGreaterThan(50);
    // The fan before it was rounds, and nothing of the curtain was.
    expect(named(calls, "enemyShot")).toHaveLength(superWardenRules.shots);
  });

  function sweeping(ship: { x: number; y: number }) {
    const fixture = arena(ship);
    fixture.handler.step(0.016, fixture.context);
    const middle = superWardenRules.beamAim + superWardenRules.beamSweep / 2;
    Object.assign(fixture.handler.state, { beamStarted: 0, age: middle - 0.01, aim: Math.PI / 2 });
    fixture.calls.length = 0;
    return fixture;
  }

  it("fires a fan from its turrets, one shot of it straight through the fighter", () => {
    const ship = { x: 230, y: 420 };
    const { handler, context, calls } = arena(ship);
    handler.step(0.016, context);
    handler.step(superWardenRules.firstShot, context);
    const shots = named(calls, "enemyShot") as [string, number, number, number, number][];
    expect(new Set(shots.map(([, x]) => Math.round(x))).size).toBe(superWardenRules.shots);
    const misses = shots.map(([, x, y, vx, vy]) =>
      Math.abs(((ship.x - x) * vy - (ship.y - y) * vx) / Math.hypot(vx, vy)),
    );
    expect(Math.min(...misses)).toBeLessThan(1);
  });

  it("takes half as much again while its nose is open, except from a super bomb", () => {
    const { handler, sprite, context } = bossWith(fullHp);
    handler.hit(sprite, 10, context);
    expect(handler.hp).toBe(fullHp - 10);
    Object.assign(handler.state, { age: 12, beamStarted: 10 });
    handler.hit(sprite, 10, context);
    expect(handler.hp).toBe(fullHp - 25);
    handler.bombed(150, context);
    expect(handler.hp).toBe(fullHp - 175);
  });

  it("burns its meter white-hot while the nose is open", () => {
    const { handler, context, calls } = sweeping({ x: 0, y: 130 });
    handler.step(0.005, context);
    expect(named(calls, "meter.fillStyle")[1]).toEqual(["meter.fillStyle", bossMeter.weak, 1]);
  });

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
