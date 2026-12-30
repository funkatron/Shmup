import { describe, expect, it } from "vitest";
import type { ReaperLane } from "./encounters";
import { sliderDefaults } from "./slider-param";
import {
  reaperBladeAngle,
  reaperBladeCone,
  reaperBladeDeploy,
  reaperDrift,
  reaperFanAngles,
  reaperFirstCooldown,
  reaperParams,
  reaperRules,
  reaperRulesFrom,
  reaperShown,
  reaperStriking,
  reaperTwinStagger,
  reaperUnveilShare,
  stepReaper,
  type ReaperState,
} from "./reaper";

// The game's Reaper before it moved here (build d559eca), kept verbatim to prove nothing changed.
const oldLanes = {
  [-1]: { center: 90, swing: 50, min: 40, max: 140 },
  0: { center: 180, swing: 100, min: 40, max: 320 },
  1: { center: 270, swing: 50, min: 220, max: 320 },
} as const;
function oldDrift(lane: ReaperLane, phase: number) {
  const { center, swing } = oldLanes[lane];
  const mirror = lane === 1 ? -1 : 1;
  return { x: center + mirror * swing * Math.sin(phase * 1.1), y: 120 + 125 * (0.5 - 0.5 * Math.cos(phase * 0.9)) };
}
type OldReaper = ReaperState & { x: number; y: number; hp: number; lane: ReaperLane };
/** The old update without its drawing: returns the fan's headings, the cone's aim and the blade's angle. */
function oldStep(reaper: OldReaper, seconds: number, ship: { x: number; y: number }) {
  const out: { fan?: number[]; aiming?: number; sweeping?: number } = {};
  const boost = 1 + (1 - reaper.hp / 50) * 0.5;
  reaper.age += seconds;
  reaper.phase += seconds * 0.9 * boost;
  const entry = 190 * (1 - Math.min(1, reaper.age / 1.5));
  let { x: tx, y: ty } = oldDrift(reaper.lane, reaper.phase);
  if (reaper.attack === 1 || reaper.attack === 2) {
    const { min, max } = oldLanes[reaper.lane];
    tx = Math.min(max, Math.max(min, ship.x));
    ty = Math.max(40, Math.min(340, ship.y - 130 * 0.78));
  }
  reaper.x += (tx - reaper.x) * Math.min(1, seconds * (reaper.attack === 1 ? 3 : 5));
  reaper.y += (ty - entry - reaper.y) * Math.min(1, seconds * 4);
  if (reaper.attack === 0) {
    reaper.cooldown -= seconds * boost;
    if (reaper.cooldown <= 0 && reaper.age >= 1.5) {
      const aim = Math.atan2(ship.y - reaper.y, ship.x - reaper.x);
      if (reaper.volley++ % 3 === 2) {
        reaper.attack = 1;
        reaper.attackAge = 0;
        reaper.aim = aim;
      } else {
        out.fan = [-2, -1, 0, 1, 2].map((j) => aim + (j * Math.PI) / 16);
        reaper.cooldown = 1;
      }
    }
  } else {
    reaper.attackAge += seconds;
    if (reaper.attack === 1) {
      reaper.aim = Math.atan2(ship.y - reaper.y, ship.x - reaper.x);
      out.aiming = reaper.aim;
      if (reaper.attackAge >= 0.75) {
        reaper.attack = 2;
        reaper.attackAge = 0;
      }
    } else if (reaper.attack === 2) {
      const p = Math.min(1, reaper.attackAge / 0.5);
      out.sweeping = reaper.aim + ((p - 0.5) * 75 * Math.PI) / 180;
      if (p >= 1) {
        reaper.attack = 3;
        reaper.attackAge = 0;
      }
    } else if (reaper.attackAge >= 1.25) {
      reaper.attack = 0;
      reaper.cooldown = 0.5;
    }
  }
  return out;
}

// The game's values before Edward's Tune run on build 3054a3a (2026-12-17).
const previousRules = {
  ...reaperRules,
  cloak: 0,
  pace: 0.9,
  closing: 100,
  sweep: 100,
  top: 120,
  interval: 1,
  fanSpread: 45,
  bladeEvery: 3,
  bladeAim: 0.75,
  bladeSweep: 0.5,
  bladeArc: 75,
  bladeLength: 130,
  bladeFold: 1.25,
  dive: 125,
  rage: 50,
  firstShot: 1.5,
  shots: 5,
};

const fresh = (lane: ReaperLane) => ({
  age: 0,
  phase: 0,
  cooldown: lane === 1 ? 2 : 1.5,
  attack: 0,
  attackAge: 0,
  volley: 0,
  aim: 0,
});

describe("Reaper", () => {
  it("drifts on the same paths as before in every lane", () => {
    for (const lane of [-1, 0, 1] as const)
      for (let phase = 0; phase < 20; phase += 0.05) {
        expect(reaperDrift(lane, phase, previousRules).x).toBeCloseTo(oldDrift(lane, phase).x, 12);
        expect(reaperDrift(lane, phase, previousRules).y).toBeCloseTo(oldDrift(lane, phase).y, 12);
      }
  });

  it("flies, fans, aims, sweeps and folds exactly as before, losing hit points as it goes", () => {
    for (const lane of [-1, 0, 1] as const) {
      const now = { ...fresh(lane), x: 180, y: -100 };
      const before: OldReaper = { ...fresh(lane), x: 180, y: -100, hp: 50, lane };
      let fans = 0,
        sweeps = 0;
      for (let frame = 0; frame < 60 * 40; frame++) {
        // A fighter that keeps moving, and a Reaper that keeps taking damage, so its rage grows.
        const ship = { x: 180 + 150 * Math.sin(frame / 97), y: 470 + 60 * Math.cos(frame / 61) };
        if (frame % 90 === 0 && before.hp > 2) before.hp -= 2;
        const a = stepReaper(now, now, 1 / 60, lane, before.hp / 50, ship, previousRules);
        const b = oldStep(before, 1 / 60, ship);
        for (const key of ["x", "y", "age", "phase", "cooldown", "attackAge", "aim"] as const)
          expect(now[key]).toBeCloseTo(before[key], 9);
        expect([now.attack, now.volley]).toEqual([before.attack, before.volley]);
        expect(a.fan?.length).toBe(b.fan?.length);
        a.fan?.forEach((angle, i) => expect(angle).toBeCloseTo(b.fan![i], 12));
        expect(a.aiming).toBe(b.aiming);
        expect(a.sweeping).toBe(b.sweeping);
        if (a.fan) fans++;
        if (a.sweeping !== undefined) sweeps++;
      }
      expect(fans).toBeGreaterThan(10);
      expect(sweeps).toBeGreaterThan(10);
    }
  });

  it("staggers the right twin's first attack", () => {
    expect(reaperFirstCooldown(0)).toBe(1.3);
    expect(reaperFirstCooldown(-1)).toBe(1.3);
    expect(reaperFirstCooldown(1)).toBeCloseTo(3.5, 9);
  });

  it("closes on its target in proportion to its closing rate, sideways and downwards", () => {
    const moved = (closing: number) => {
      const body = { x: 0, y: 0 };
      stepReaper({ ...fresh(0), age: 5 }, body, 1 / 60, 0, 1, { x: 180, y: 400 }, { ...reaperRules, closing });
      return body;
    };
    const full = moved(100);
    const slowed = moved(85);
    expect(full.x).toBeGreaterThan(0);
    expect(full.y).toBeGreaterThan(0);
    expect(slowed.x / full.x).toBeCloseTo(0.85, 9);
    expect(slowed.y / full.y).toBeCloseTo(0.85, 9);
  });

  it("starts no attack while it waits, then attacks at once", () => {
    const state = fresh(0);
    const body = { x: 180, y: -100 };
    const ship = { x: 180, y: 480 };
    const rules = { ...reaperRules, cloak: 0 };
    for (let frame = 0; frame < 60 * 5; frame++) stepReaper(state, body, 1 / 60, 0, 1, ship, rules, true);
    expect(reaperStriking(state)).toBe(false);
    expect(stepReaper(state, body, 1 / 60, 0, 1, ship, rules, false).bladeStarted).toBe(true);
  });

  it("finishes a strike it has begun while it waits", () => {
    const state = { ...fresh(0), age: 5, attack: 1 };
    const body = { x: 180, y: 100 };
    let swept = false;
    for (let frame = 0; frame < 60 * 3; frame++) {
      const step = stepReaper(state, body, 1 / 60, 0, 1, { x: 180, y: 400 }, reaperRules, true);
      if (step.sweeping !== undefined) swept = true;
    }
    expect(swept).toBe(true);
    expect(reaperStriking(state)).toBe(false);
  });

  it("never draws its blade when tuned to 0, firing only fans", () => {
    const rules = { ...reaperRules, bladeEvery: 0 };
    const state = fresh(0);
    const body = { x: 180, y: -100 };
    for (let frame = 0; frame < 60 * 20; frame++) stepReaper(state, body, 1 / 60, 0, 1, { x: 180, y: 480 }, rules);
    expect(state.attack).toBe(0);
  });

  it("shows the blade's cone, sweep and unfolding from its rules", () => {
    const [a, b] = reaperBladeCone(1, previousRules);
    expect(b - a).toBeCloseTo((75 * Math.PI) / 180, 12);
    expect(reaperBladeAngle(1, 0, previousRules)).toBeCloseTo(a, 12);
    expect(reaperBladeAngle(1, 0.5, previousRules)).toBeCloseTo(b, 12);
    expect(reaperBladeDeploy({ ...fresh(0), attack: 1, attackAge: 0.375 }, previousRules)).toBeCloseTo(0.5);
    expect(reaperBladeDeploy({ ...fresh(0), attack: 3, attackAge: 1.25 }, previousRules)).toBe(0);
    expect(reaperFanAngles(0, previousRules)).toHaveLength(5);
  });

  // Edward, 2026-12-28: "at first move slowly onto the play field, but be cloaked ... they'll fade in quick when
  // they are about to start their fast movement."
  describe("cloaked", () => {
    const ship = { x: 180, y: 400 };
    /** Flies a new Reaper for `seconds`, returning when its cloak began to fall and when it first struck. */
    function arrive(lane: ReaperLane, seconds = 12, { waits = false, hpShare = 1 } = {}) {
      const state: ReaperState = { ...fresh(lane), cooldown: reaperFirstCooldown(lane) };
      const body = { x: 180, y: -100 };
      const at: { unveils?: number; strikes?: number; shownAtStrike?: number } = {};
      for (let t = 1 / 60; t <= seconds; t += 1 / 60) {
        const step = stepReaper(state, body, 1 / 60, lane, hpShare, ship, reaperRules, waits);
        if (step.unveils) {
          expect(at.unveils).toBeUndefined();
          at.unveils = t;
        }
        if (step.bladeStarted) {
          at.strikes ??= t;
          at.shownAtStrike ??= reaperShown(state);
        }
      }
      return { state, body, ...at };
    }

    it("slides in unseen, then drops its cloak just before its first attack", () => {
      const { unveils, strikes, shownAtStrike } = arrive(0);
      expect(unveils).toBeCloseTo(reaperRules.cloak - reaperRules.reveal, 1);
      expect(strikes).toBeCloseTo(reaperRules.cloak, 1);
      expect(shownAtStrike).toBe(1);
    });

    it("keeps the right twin cloaked until its own turn comes", () => {
      expect(arrive(1).unveils! - arrive(-1).unveils!).toBeCloseTo(reaperTwinStagger, 1);
    });

    it("stays cloaked while it waits for its twin", () => {
      const { state, unveils } = arrive(0, 12, { waits: true });
      expect(unveils).toBeUndefined();
      expect(reaperShown(state)).toBe(0);
    });

    it("drops its cloak early once badly hit, even while it waits", () => {
      expect(arrive(0, 12, { waits: true, hpShare: reaperUnveilShare }).unveils).toBeUndefined();
      expect(arrive(0, 12, { waits: true, hpShare: reaperUnveilShare - 0.01 }).unveils).toBeLessThan(0.1);
    });

    it("is on the screen for at least half of its slide, moving slowly", () => {
      const half = arrive(0, reaperRules.cloak / 2);
      const later = arrive(0, reaperRules.cloak / 2 + 1);
      expect(half.body.y).toBeGreaterThan(0);
      expect(later.body.y - half.body.y).toBeLessThan(60);
    });

    it("fades in over its reveal time, and is always in full view when tuned to no cloak", () => {
      const state = { ...fresh(0), unveiled: reaperRules.reveal / 2 };
      expect(reaperShown(state)).toBeCloseTo(0.5);
      expect(reaperShown(fresh(0), { ...reaperRules, cloak: 0 })).toBe(1);
    });
  });

  it("rebuilds the game's rules from the slider defaults", () => {
    expect(reaperRulesFrom(sliderDefaults(reaperParams))).toEqual(reaperRules);
  });
});
