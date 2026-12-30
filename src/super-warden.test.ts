import { describe, expect, it } from "vitest";
import {
  newSuperWardenState,
  stepSuperWarden,
  superWardenHealth,
  superWardenParams,
  superWardenRules,
  superWardenRulesFrom,
  superWardenStage,
  superWardenFanTurn,
  superWardenNose,
  superWardenOpen,
  superWardenVolley,
  podLaunches,
  turretShots,
} from "./super-warden";
import { sliderDefaults } from "./slider-param";

type Old = {
  bossAge: number;
  bossPhase: number;
  nextFan: number;
  bossAttack: "fan" | "barrage" | "beam";
  beamStarted: number;
  aim: number;
  warned: boolean;
  salvo: number;
  x: number;
  y: number;
};
type OldEvents = {
  phase: number;
  charge: boolean;
  beam?: { angle: number; age: number; core: { x: number; y: number }; width?: number };
  lines: { x: number; angle: number }[];
  fire: boolean;
};

// The game's boss update before it moved here (build 1f53f94), kept verbatim without its drawing,
// sound and beam hit test, which it reports instead. `drop` stands for the hull's drawn height × 0.38
// and `coreRise` for the core's depth behind the nose.
function oldUpdate(
  o: Old,
  hp: number,
  seconds: number,
  ship: { x: number; y: number },
  drop: number,
  coreRise: number,
) {
  const events: OldEvents = { phase: 0, charge: false, lines: [], fire: false };
  o.bossAge += seconds;
  const fraction = Math.max(0, hp / 600);
  const boost = 2 - fraction;
  const phase = fraction > 2 / 3 ? 0 : fraction > 1 / 3 ? 1 : 2;
  events.phase = phase;
  o.bossPhase += seconds * 40 * boost;
  o.x = 180 + 22 * Math.sin(o.bossPhase / 100);
  o.y = 110 - 200 * (1 - Math.min(1, o.bossAge / 1.8));
  const x = o.x,
    y = o.y + drop;
  if (o.beamStarted >= 0) {
    const age = o.bossAge - o.beamStarted;
    const core = { x, y: y - coreRise };
    if (age < 2) {
      o.aim = Math.atan2(ship.y - core.y, ship.x - core.x);
      events.beam = { angle: o.aim, age, core };
    } else if (age < 5) {
      const p = (age - 2) / 3;
      const a = o.aim + ((p - 0.5) * Math.PI) / 6;
      const w = 70 * Math.max(0.08, Math.min(1, p * 25, (1 - p) * 25));
      events.beam = { angle: a, age, core, width: w };
    } else if (age >= 8) {
      o.beamStarted = -1;
      o.nextFan = o.bossAge + 1;
    }
    return events;
  }
  if (o.bossAge < o.nextFan - 1) return events;
  if (!o.warned) {
    o.bossAttack =
      phase === 0
        ? "fan"
        : phase === 1
          ? o.salvo % 2
            ? "barrage"
            : "fan"
          : (["fan", "barrage", "beam"] as const)[o.salvo % 3];
    o.aim = Math.atan2(ship.y - y, ship.x - x);
    events.charge = true;
    o.warned = true;
    if (o.bossAttack === "beam") {
      o.beamStarted = o.bossAge;
      o.warned = false;
      o.salvo++;
      return events;
    }
  }
  for (let i = 0; i < 10; i++) {
    const k = i / 9 - 0.5;
    const a = o.bossAttack === "barrage" ? Math.PI / 2 : o.aim + (k * 130 * Math.PI) / 180;
    const sx = o.bossAttack === "barrage" ? x + k * 270 : x;
    events.lines.push({ x: sx, angle: a });
  }
  if (o.bossAge >= o.nextFan) {
    events.fire = true;
    o.salvo++;
    o.nextFan = o.bossAge + Math.max(1, 1 / (0.75 * boost));
    o.warned = false;
  }
  return events;
}

// The game's values before Edward's Tune run on build 3054a3a (2026-12-17).
const previousRules = {
  ...superWardenRules,
  hp: 600,
  pace: 40,
  beamAim: 2,
  height: 110,
  stage3: 100 / 3,
  firstShot: 2.8,
  beamSweep: 3,
  beamArc: 30,
  beamWidth: 70,
  warn: 1,
  shots: 10,
  interval: 1 / 0.75,
};

describe("Super Warden", () => {
  it("sways, warns, fires and sweeps its beam exactly as before through all three stages, apart from the turn of its fans", () => {
    const drop = 95.4;
    const coreRise = (300 * 25) / 104;
    const now = newSuperWardenState(previousRules);
    const before: Old = {
      bossAge: 0,
      bossPhase: 0,
      nextFan: 2.8,
      bossAttack: "fan",
      beamStarted: -1,
      aim: 0,
      warned: false,
      salvo: 0,
      x: 0,
      y: 0,
    };
    let fans = 0;
    const seen = { fires: 0, barrages: 0, beams: 0, sweeps: 0 };
    for (let frame = 0; frame < 60 * 70; frame++) {
      const hp = Math.max(0, 600 - frame / 6);
      const ship = { x: 180 + 150 * Math.sin(frame / 71), y: 470 - 40 * Math.cos(frame / 37) };
      const step = stepSuperWarden(
        now,
        1 / 60,
        superWardenHealth(hp, previousRules),
        ship,
        { muzzleDrop: drop, coreRise },
        previousRules,
      );
      const old = oldUpdate(before, hp, 1 / 60, ship, drop, coreRise);
      const turn = before.bossAttack === "fan" ? superWardenFanTurn(fans, previousRules) : 0;
      if (old.fire && before.bossAttack === "fan") fans++;
      expect(now).toEqual({
        age: before.bossAge,
        phase: before.bossPhase,
        next: before.nextFan,
        attack: before.bossAttack,
        warned: before.warned,
        beamStarted: before.beamStarted,
        aim: before.aim,
        range: expect.any(Number),
        salvo: before.salvo,
        fans,
      });
      expect([step.x, step.y, step.stage]).toEqual([before.x, before.y, old.phase]);
      expect(step.muzzle).toEqual({ x: before.x, y: before.y + drop });
      expect(step.charge ?? false).toBe(old.charge);
      expect(step.beam).toEqual(old.beam);
      expect(step.volley ?? []).toEqual(
        old.lines.map(({ x, angle }) => ({ x, angle: expect.closeTo(angle + turn, 9) })),
      );
      expect(step.fire ?? false).toBe(old.fire);
      if (old.fire) seen.fires++;
      if (old.fire && before.bossAttack === "barrage") seen.barrages++;
      if (step.beamStarted) seen.beams++;
      if (old.beam?.width) seen.sweeps++;
    }
    expect(seen.fires).toBeGreaterThan(20);
    expect(seen.barrages).toBeGreaterThan(3);
    expect(seen.beams).toBeGreaterThan(1);
    expect(seen.sweeps).toBeGreaterThan(100);
  });

  it("changes stage at the same hit points as before", () => {
    for (let hp = 0; hp <= 600; hp += 0.125) {
      const fraction = Math.max(0, hp / 600);
      expect(superWardenStage(superWardenHealth(hp, previousRules), previousRules)).toBe(
        fraction > 2 / 3 ? 0 : fraction > 1 / 3 ? 1 : 2,
      );
    }
  });

  it("holds its beam on its last aim when tuned to no sweep arc", () => {
    const rules = { ...superWardenRules, stage2: 100, stage3: 100, firstShot: 1 };
    const state = { ...newSuperWardenState(rules), salvo: 2 };
    const angles = new Set<number>();
    for (let frame = 0; frame < 60 * 6; frame++) {
      const step = stepSuperWarden(
        state,
        1 / 60,
        0.5,
        { x: 200, y: 470 },
        { muzzleDrop: 95, coreRise: 72 },
        {
          ...rules,
          beamArc: 0,
        },
      );
      if (step.beam?.width !== undefined) angles.add(step.beam.angle);
    }
    expect(angles.size).toBe(1);
  });

  it.each([4, 6])("sends one shot of a fan of %i straight along its aim, from either side by turns", (shots) => {
    const rules = { ...superWardenRules, shots };
    const fan = (fans: number) => superWardenVolley("fan", 180, 1.2, rules, fans).map(({ angle }) => angle);
    for (const fans of [0, 1, 2, 3])
      expect(Math.min(...fan(fans).map((angle) => Math.abs(angle - 1.2)))).toBeCloseTo(0);
    expect(fan(0)).not.toEqual(fan(1));
    expect(fan(0)).toEqual(fan(2));
  });

  it("leaves a fan of an odd number alone, as its middle shot is aimed already", () => {
    const rules = { ...superWardenRules, shots: 5, fanSpread: 80 };
    const degrees = superWardenVolley("fan", 180, 0, rules, 1).map(({ angle }) => (angle * 180) / Math.PI);
    [-40, -20, 0, 20, 40].forEach((angle, index) => expect(degrees[index]).toBeCloseTo(angle));
  });

  it("spreads a curtain evenly across its width, straight down", () => {
    const shots = superWardenVolley("barrage", 180, 0, { ...superWardenRules, shots: 3, curtainWidth: 100 });
    expect(shots).toEqual([
      { x: 130, angle: Math.PI / 2 },
      { x: 180, angle: Math.PI / 2 },
      { x: 230, angle: Math.PI / 2 },
    ]);
  });

  it("rebuilds the game's rules from the slider defaults", () => {
    expect(superWardenRulesFrom(sliderDefaults(superWardenParams))).toEqual(superWardenRules);
  });
});

describe("the nose", () => {
  const at = (age: number) => ({ ...newSuperWardenState(), age: 100 + age, beamStarted: 100 });
  const { beamAim, beamSweep } = superWardenRules;

  it("is shut with no beam", () => {
    expect(superWardenNose(newSuperWardenState())).toBe(0);
    expect(superWardenOpen(newSuperWardenState())).toBe(false);
  });

  it("opens as the beam aims, stays open while it fires, and shuts before the next attack", () => {
    expect(superWardenNose(at(0))).toBe(0);
    expect(superWardenNose(at(0.35))).toBeCloseTo(0.5);
    expect(superWardenNose(at(beamAim))).toBe(1);
    expect(superWardenNose(at(beamAim + beamSweep))).toBe(1);
    expect(superWardenOpen(at(beamAim + beamSweep))).toBe(true);
    expect(superWardenNose(at(beamAim + beamSweep + superWardenRules.beamRest))).toBe(0);
  });
});

describe("the turrets", () => {
  const hull = { x: 180, y: 140 };
  const muzzle = { x: 180, y: 220 };

  it("bring a fan to the places it always reached at the fighter's range", () => {
    const range = 210;
    const fan = superWardenVolley("fan", muzzle.x, 1.4);
    const shots = turretShots(fan, muzzle, range, hull);
    expect(new Set(shots.map(({ turret }) => turret)).size).toBe(6);
    shots.forEach(({ x, y, angle }, index) => {
      const to = {
        x: muzzle.x + range * Math.cos(fan[index].angle),
        y: muzzle.y + range * Math.sin(fan[index].angle),
      };
      expect((to.x - x) * Math.sin(angle) - (to.y - y) * Math.cos(angle)).toBeCloseTo(0);
      expect((to.x - x) * Math.cos(angle) + (to.y - y) * Math.sin(angle)).toBeGreaterThan(0);
    });
  });

  it("share a larger fan among them", () => {
    const rules = { ...superWardenRules, shots: 11 };
    const shots = turretShots(superWardenVolley("fan", 180, 1.5, rules), muzzle, 200, hull);
    expect(shots).toHaveLength(11);
    expect(new Set(shots.map(({ turret }) => turret)).size).toBe(6);
  });
});

describe("the missile pods", () => {
  const hull = { x: 180, y: 140 };

  it("send the shipped curtain down its lanes, half from each pod, through all six tubes", () => {
    const curtain = superWardenVolley("barrage", 180, 0);
    const launches = podLaunches(curtain, hull);
    launches.forEach(({ x }, index) => expect(x).toBe(curtain[index].x));
    expect(launches.map(({ mouth }) => Math.sign(mouth.x - hull.x))).toEqual([-1, -1, -1, -1, 1, 1, 1, 1]);
    expect(new Set(launches.map(({ mouth }) => mouth.x)).size).toBe(6);
  });

  it("keep their missiles in order across the screen, so none crosses another", () => {
    for (const shots of [2, 5, 6, 11]) {
      const volley = superWardenVolley("barrage", 180, 0, { ...superWardenRules, shots });
      const launches = podLaunches(volley, hull);
      expect(launches).toHaveLength(shots);
      launches.slice(1).forEach(({ mouth }, i) => expect(mouth.x).toBeGreaterThanOrEqual(launches[i].mouth.x));
    }
  });

  it("scale with the hull", () => {
    const volley = superWardenVolley("barrage", 180, 0);
    const [full] = podLaunches(volley, hull);
    const [half] = podLaunches(volley, hull, 0.5);
    expect(half.mouth.x - hull.x).toBeCloseTo((full.mouth.x - hull.x) / 2);
  });
});
