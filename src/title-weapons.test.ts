import { describe, expect, it } from "vitest";
import { cannonRules } from "./cannon-fire";
import { droneRules } from "./drone-fire";
import { fakeSprite, recordingInk } from "./handlers/test-context";
import { missileRules, missileVolley } from "./missile-flight";
import { playfieldHeight, playfieldWidth } from "./resolution";
import { maxWeaponLevel } from "./rules";
import { titleFeatures, titleShip, titleTurn, turnSeconds, type TitleFeature } from "./title-art";
import { pinRules } from "./test-rules";
import { TitleWeapons } from "./title-weapons";

pinRules();

const frame = 1 / 60;
const turnFrames = Math.round(turnSeconds / frame);

function show() {
  const sprites: ReturnType<typeof fakeSprite>[] = [];
  const calls: unknown[][] = [];
  const add = (x: number, y: number) => {
    const sprite = Object.assign(fakeSprite(x, y), { active: true });
    sprites.push(sprite);
    return sprite;
  };
  const weapons = new TitleWeapons({ addInk: () => recordingInk(calls), addMissile: add, addDrone: add });
  let frames = 0;
  /** Runs on by `count` frames, calling `each` after every one. */
  const run = (count: number, each: (turn: ReturnType<typeof titleTurn>) => void = () => {}) => {
    for (let i = 0; i < count; i++) {
      // The middle of the frame, so no rounding puts one in the wrong turn.
      const turn = titleTurn((frames + 0.5) * frame);
      weapons.step(frame, turn);
      frames++;
      each(turn);
    }
  };
  return { weapons, sprites, run };
}

/** Everything one whole turn of `feature` fires, each piece counted once. */
function firedIn(feature: TitleFeature) {
  const { weapons, run } = show();
  run(titleFeatures.indexOf(feature) * turnFrames);
  const seen = { bolts: new Set<object>(), missiles: new Set<object>(), beams: new Set<object>() };
  const before = new Set<object>([...weapons.bolts, ...weapons.missiles, ...weapons.beams.beams]);
  run(turnFrames, () => {
    for (const bolt of weapons.bolts) if (!before.has(bolt)) seen.bolts.add(bolt);
    for (const missile of weapons.missiles) if (!before.has(missile)) seen.missiles.add(missile);
    for (const beam of weapons.beams.beams) if (!before.has(beam)) seen.beams.add(beam);
  });
  return { bolts: seen.bolts.size, missiles: seen.missiles.size, beams: seen.beams.size };
}

describe("the title's weapons", () => {
  it("fire the cannon at the flight's rate, from a full cannon's barrels, and nothing else in its turn", () => {
    const { bolts, missiles, beams } = firedIn("cannon");
    const barrels = 4;
    expect(bolts / barrels).toBeGreaterThanOrEqual(turnSeconds * cannonRules.shotsPerSecond - 1);
    expect(bolts / barrels).toBeLessThanOrEqual(turnSeconds * cannonRules.shotsPerSecond + 1);
    expect({ missiles, beams }).toEqual({ missiles: 0, beams: 0 });
  });

  it("launch the flight's full volley each time it would be ready", () => {
    const volleys = Math.round(turnSeconds / missileRules.cooldownSeconds);
    expect(firedIn("missiles")).toEqual({
      bolts: 0,
      missiles: volleys * missileVolley(maxWeaponLevel).length,
      beams: 0,
    });
  });

  it("fire all four drones together, as often as in a flight", () => {
    const { bolts, missiles, beams } = firedIn("drones");
    expect({ bolts, missiles }).toEqual({ bolts: 0, missiles: 0 });
    expect(beams % 4).toBe(0);
    expect(Math.abs(beams / 4 - turnSeconds / droneRules.volleySeconds)).toBeLessThanOrEqual(1);
  });

  it("fly the drones through three formations: in a row ahead, circling, and fanned out", () => {
    const { weapons, run } = show();
    const { drones } = weapons.wing;
    run(2 * turnFrames + Math.round(0.9 / frame));
    for (const drone of drones) expect(drone.y).toBeCloseTo(drones[0].y);
    expect(drones[0].y).toBeLessThan(titleShip.y - 30);
    run(Math.round(1 / frame));
    const reach = drones.map((drone) => Math.hypot(drone.x - titleShip.x, drone.y - titleShip.y));
    for (const distance of reach) expect(Math.abs(distance - reach[0])).toBeLessThan(2);
    const before = drones[0].x;
    run(1);
    expect(drones[0].x).not.toBeCloseTo(before);
    run(Math.round(0.9 / frame));
    // One to each corner, pointing outward.
    const corners = drones.map((drone) => `${drone.x > titleShip.x} ${drone.y > titleShip.y}`);
    expect(new Set(corners).size).toBe(4);
    for (const drone of drones) expect(Math.sign(Math.sin(drone.rotation))).toBe(Math.sign(drone.x - titleShip.x));
  });

  it("bring the drones back beside the fighter, nose up, when their turn is over", () => {
    const { weapons, run } = show();
    const places = () =>
      weapons.wing.drones.map(({ x, y, rotation }) => [x, y, Math.sin(rotation), Math.cos(rotation)]);
    const start = places();
    run(titleFeatures.length * turnFrames + Math.round(1.5 / frame));
    places().forEach((place, i) => place.forEach((value, j) => expect(value).toBeCloseTo(start[i][j])));
  });

  it("leave nothing behind, however long the title is left on", () => {
    const { weapons, sprites, run } = show();
    let most = 0;
    run(20 * titleFeatures.length * turnFrames, () => {
      most = Math.max(most, weapons.bolts.length + weapons.missiles.length + weapons.beams.beams.length);
      for (const { sprite } of weapons.missiles) {
        expect(sprite.x).toBeGreaterThan(-50);
        expect(sprite.x).toBeLessThan(playfieldWidth + 50);
        expect(sprite.y).toBeLessThan(playfieldHeight + 50);
      }
    });
    expect(most).toBeLessThan(60);
    // The four drones, and only the missiles still flying.
    const alive = sprites.filter((sprite) => !(sprite as unknown as { destroyed: boolean }).destroyed);
    expect(alive).toHaveLength(4 + weapons.missiles.length);
  });
});
