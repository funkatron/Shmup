import { describe, expect, it } from "vitest";
import { flakGun, gunCharge, gunRecoil, newGroundGun, stepGroundGun, tankGun, type GroundGunRules } from "./ground-gun";

// Pinned, so that these test how a gun works and not what Edward last tuned it to.
Object.assign(flakGun, { firstShot: 0.5, interval: 1.4, charge: 0.45, shots: 3, fanSpread: 24, burst: 1 });
Object.assign(tankGun, { interval: 1.8, charge: 0.4, shots: 1, burst: 2, burstGap: 0.15 });

const frame = 1 / 60;
const at = { x: 60, y: 100 };
const ship = { x: 180, y: 400 };

/** Runs a new gun for `seconds`, listing when each volley leaves and its headings. */
function volleys(rules: GroundGunRules, seconds: number, truce: (time: number) => boolean = () => false) {
  const gun = newGroundGun(rules);
  const fired: { time: number; fan: number[] }[] = [];
  for (let i = 1; i <= Math.round(seconds / frame); i++) {
    const { fan } = stepGroundGun(gun, at, frame, ship, rules, truce(i * frame));
    if (fan) fired.push({ time: i * frame, fan });
  }
  return { gun, fired };
}

describe("ground guns", () => {
  it("fire a fan about the fighter, first after a charge and then at their interval", () => {
    const { fired } = volleys(flakGun, 5);
    expect(fired[0].time).toBeCloseTo(flakGun.firstShot + flakGun.charge, 1);
    expect(fired[1].time - fired[0].time).toBeCloseTo(flakGun.interval + flakGun.charge, 1);
    expect(fired[1].fan).toHaveLength(flakGun.shots);
    const aim = Math.atan2(ship.y - at.y, ship.x - at.x);
    expect(fired[1].fan[1]).toBeCloseTo(aim, 1);
  });

  it("fire a tank's rounds in a burst along one heading", () => {
    const { fired } = volleys(tankGun, 2);
    expect(fired).toHaveLength(2);
    expect(fired[1].time - fired[0].time).toBeCloseTo(tankGun.burstGap, 1);
    expect(fired[1].fan).toEqual(fired[0].fan);
  });

  it("start nothing in a truce, then fire soon after it", () => {
    const { fired } = volleys(flakGun, 4, (time) => time < 3);
    expect(fired[0].time).toBeGreaterThan(3);
    expect(fired[0].time).toBeLessThan(3 + flakGun.charge + 0.1);
  });

  it("finish a charge the truce comes upon", () => {
    const { fired } = volleys(flakGun, 3, (time) => time > flakGun.firstShot + 0.1);
    expect(fired).toHaveLength(1);
  });

  it("show their charge building, and a kick that is soon over", () => {
    const { gun } = volleys(flakGun, flakGun.firstShot + flakGun.charge * 0.6);
    expect(gunCharge(gun, flakGun)).toBeGreaterThan(0.4);
    expect(gunRecoil({ ...gun, sinceFired: 0 })).toBe(1);
    expect(gunRecoil({ ...gun, sinceFired: 1 })).toBe(0);
  });
});
