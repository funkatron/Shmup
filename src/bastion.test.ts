import { describe, expect, it } from "vitest";
import {
  bastionFanAngles,
  bastionGunOffset,
  bastionParams,
  bastionRecoil,
  bastionRules,
  bastionRulesFrom,
  newBastionGun,
  stepBastionGun,
  type BastionGun,
} from "./bastion";
import { sliderDefaults } from "./slider-param";

// The game's gun update before it moved here (build 683ef4a), kept verbatim without its drawing.
function oldStep(g: BastionGun, gx: number, y: number, seconds: number, ship: { x: number; y: number }) {
  const out: { charging: boolean; fan?: number[] } = { charging: false };
  if (y > 15 && y < ship.y - 25) {
    const aim = Math.atan2(ship.y - y, ship.x - gx);
    if (g.charge < 0) {
      const delta = Math.atan2(Math.sin(aim - g.angle), Math.cos(aim - g.angle));
      g.angle += Math.max((-Math.PI / 3) * seconds, Math.min((Math.PI / 3) * seconds, delta));
      g.cooldown -= seconds;
      if (g.cooldown <= 0) g.charge = 0.5;
    }
    if (g.charge >= 0) {
      g.charge -= seconds;
      out.charging = true;
      if (g.charge <= 0) {
        out.fan = [-1, 0, 1].map((j) => g.angle + (j * 25 * Math.PI) / 360);
        g.charge = -1;
        g.cooldown = 1.5;
      }
    }
  }
  return out;
}

// The game's values before Edward's Tune run on build 3054a3a (2026-12-17).
const previousRules = {
  ...bastionRules,
  turn: 60,
  firstShot: 0.8,
  shots: 3,
  shotSpeed: 200,
  stagger: 0.35,
  fanSpread: 25,
};

describe("Bastion roof guns", () => {
  it("turn, charge and fire exactly as before as their roof scrolls past a moving fighter", () => {
    for (const index of [0, 1]) {
      const now = newBastionGun(index, previousRules);
      const before: BastionGun = { hp: 4, angle: Math.PI / 2, cooldown: 0.8 + index * 0.35, charge: -1 };
      const offset = index === 0 ? -23.56 : 23.56;
      const gx = 180 + offset;
      expect(now).toEqual(before);
      expect(bastionGunOffset(index, previousRules)).toBe(offset);
      let fans = 0;
      for (let frame = 0; frame < 60 * 8; frame++) {
        const y = -40 + 1.6 * frame;
        const ship = { x: 180 + 140 * Math.sin(frame / 53), y: 520 };
        const a = stepBastionGun(now, gx, y, 1 / 60, ship, previousRules);
        const b = oldStep(before, gx, y, 1 / 60, ship);
        expect(now).toEqual(before);
        expect(a.charging).toBe(b.charging);
        expect(a.fan?.length).toBe(b.fan?.length);
        a.fan?.forEach((angle, i) => expect(angle).toBeCloseTo(b.fan![i], 12));
        expect(bastionRecoil(now, previousRules)).toBe(
          Math.max(0, 1 - (1.5 - before.cooldown) / 0.12) * 5 * (before.charge < 0 ? 1 : 0),
        );
        if (a.fan) fans++;
      }
      expect(fans).toBeGreaterThanOrEqual(2);
    }
  });

  it("holds fire until the roof is on screen and the fighter is below it", () => {
    const gun = { ...newBastionGun(0), cooldown: 0 };
    expect(stepBastionGun(gun, 180, 10, 1 / 60, { x: 180, y: 500 }).charging).toBe(false);
    expect(stepBastionGun(gun, 180, 300, 1 / 60, { x: 180, y: 310 }).charging).toBe(false);
    expect(stepBastionGun(gun, 180, 300, 1 / 60, { x: 180, y: 500 }).charging).toBe(true);
  });

  it("fires as soon as it is ready when tuned to no charge", () => {
    const rules = { ...bastionRules, charge: 0 };
    const gun = { ...newBastionGun(0, rules), cooldown: 0 };
    expect(stepBastionGun(gun, 180, 300, 1 / 60, { x: 180, y: 500 }, rules).fan).toHaveLength(rules.shots);
  });

  it("puts a lone gun in the middle of the roof", () => {
    expect(bastionGunOffset(0, { ...bastionRules, guns: 1 })).toBe(0);
    expect(bastionFanAngles(1, { ...bastionRules, shots: 1 })).toEqual([1]);
  });

  it("rebuilds the game's rules from the slider defaults", () => {
    expect(bastionRulesFrom(sliderDefaults(bastionParams))).toEqual(bastionRules);
  });
});
