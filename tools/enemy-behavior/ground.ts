// The ground enemies in the enemy behavior editor. Unlike the flyers, nothing is restated here: a unit drives,
// aims, fires and is drawn by the game's own modules, with the sliders' values applied to them first.
import { climbPose, climbRules, gathered } from "../../src/cruise-climb";
import { cruiseGone, turnToward } from "../../src/cruise-missile";
import { liveryOf, type GroundInk } from "../../src/ground-art";
import { newGroundGun, stepGroundGun, type GroundGun } from "../../src/ground-gun";
import { flakBase, groundKinds, gunboatWeave } from "../../src/ground-kinds";
import { groundDrive } from "../../src/ground-script";
import {
  applyGroundValues,
  groundKindOf,
  groundTuneIds,
  groundTuneNames,
  groundTuneParams,
  type GroundTuneId,
} from "../../src/ground-tuning";
import { streetCamera, streetPlace, streetScale } from "../../src/ground-unit";
import { drawUnit } from "../../src/handlers/ground-handler";
import { pacingRules } from "../../src/pacing";
import { newSam, samMissile, stepSam, type SamState } from "../../src/sam";
import { cityScrollSpeed } from "../../src/scenery";
import { sliderDefaults } from "../../src/slider-param";
import type { P } from "./paths";

type Point = { x: number; y: number };
type Missile = Point & { vx: number; vy: number; age: number; climb: number; from: Point; aimX: number };
type GroundState = Point & {
  age: number;
  /** World units down the street, and driven along it. */
  down: number;
  roll: number;
  gun?: GroundGun;
  sam?: SamState;
  missiles: Missile[];
};
type Firing = {
  ship: Point;
  fire(x: number, y: number, angle: number, speed: number): void;
};

const blurbs: Record<GroundTuneId, string> = {
  flak: "Turrets on roofs beside the street. They turn toward you, show an aim line, then fire a fan.",
  tank: "They drive down the street and fire a short burst along one line.",
  sam: "Drives, stops, raises its rack and launches cruise missiles that dive from the top and turn toward you.",
  gunboat: "Weaves down the harbour's canal, firing a fan.",
  trainEngine: "Pulls the armoured train and has no gun. Its speed is the whole train's.",
  trainGuns: "The train has two of these cars. Each fires like a flak turret.",
  trainCannon: "One heavy cannon: a long warning, then a wide fan.",
};
/** Where the preview's unit stands across the street, so its shots cross the screen as they do in the game. */
const across: Partial<Record<GroundTuneId, number>> = { flak: -102, tank: -32 };
const bodyHeight = 8;
const middle = 180;
/** A unit starts just above the screen: it is out of sight for seconds before that in the game. */
const firstSeen = -330;
const lastSeen = 110;
const missileSize = 16;

const placed = (id: GroundTuneId, down: number, age: number) => {
  const weave = id === "gunboat" ? gunboatWeave.reach * Math.sin(age * gunboatWeave.rate) : 0;
  return streetPlace((across[id] ?? 0) + weave, down, down / cityScrollSpeed);
};
const baseOf = (id: GroundTuneId) => (id === "flak" ? flakBase.crown : 0);
const apply = (id: GroundTuneId, p: P) => applyGroundValues(id, { ...sliderDefaults(groundTuneParams[id]), ...p });
const screenPlace = (id: GroundTuneId, down: number, age: number, shipX: number) => {
  const place = placed(id, down, age);
  return streetCamera(shipX)(place.x, place.y, baseOf(id) + bodyHeight);
};

function stepMissile(missile: Missile, seconds: number, ship: Point) {
  missile.climb += seconds;
  if (missile.climb < climbRules.seconds) return;
  missile.age += seconds;
  const { seek } = samMissile.course;
  if (missile.age <= seek.seconds) Object.assign(missile, turnToward(missile, missile, ship, seek.turn * seconds));
  missile.x += missile.vx * gathered(missile.age) * seconds;
  missile.y += missile.vy * gathered(missile.age) * seconds;
}

function drawMissile(ink: GroundInk, missile: Missile) {
  const climbing = missile.climb < climbRules.seconds;
  const pose = climbPose(missile.from, missile.aimX, missile.climb);
  const at = climbing ? pose : missile;
  const heading = climbing ? (pose.noseUp ? -Math.PI / 2 : Math.PI / 2) : Math.atan2(missile.vy, missile.vx);
  const size = climbing ? pose.size : 1;
  const reach = missileSize * size * (climbing ? pose.length : 1);
  const spot = (ahead: number, side: number) => ({
    x: at.x + ahead * reach * Math.cos(heading) - side * size * Math.sin(heading),
    y: at.y + ahead * reach * Math.sin(heading) + side * size * Math.cos(heading),
  });
  ink.fillStyle(climbing ? 0x8c7a94 : 0xe9e4f2, 1);
  ink.fillPoints([spot(1, 0), spot(0.7, 3), spot(-1, 3), spot(-1, -3), spot(0.7, -3)], true);
  ink.fillPoints([spot(0.1, 3), spot(-0.3, 12), spot(-0.5, 12), spot(-0.3, 3)], true);
  ink.fillPoints([spot(0.1, -3), spot(-0.3, -12), spot(-0.5, -12), spot(-0.3, -3)], true);
}

export const groundDefs = groundTuneIds.map((id) => {
  const kind = groundKindOf[id];
  const speed = () => cityScrollSpeed + groundDrive[kind];
  return {
    id,
    name: groundTuneNames[id],
    blurb: blurbs[id],
    ground: true,
    params: groundTuneParams[id],
    loop(p: P) {
      apply(id, p);
      // A SAM vehicle stops to fire, which its own scroll with the street does not.
      return (lastSeen - firstSeen) / (id === "sam" ? cityScrollSpeed : speed());
    },
    init: (): GroundState => ({ age: 0, down: firstSeen, roll: 0, missiles: [], x: middle, y: 0 }),
    pos(_state: GroundState, p: P, age: number) {
      apply(id, p);
      return [screenPlace(id, firstSeen + speed() * age, age, middle)];
    },
    step(state: GroundState, seconds: number, p: P, sim: Firing) {
      apply(id, p);
      const { gun: mount } = groundKinds[kind];
      state.age += seconds;
      if (id === "sam") state.sam ??= newSam();
      const drive = state.sam && state.sam.phase !== "drive" ? 0 : groundDrive[kind];
      state.down += (cityScrollSpeed + drive) * seconds;
      state.roll += drive * seconds;
      const place = placed(id, state.down, state.age);
      const camera = streetCamera(sim.ship.x);
      Object.assign(state, screenPlace(id, state.down, state.age, sim.ship.x));
      if (mount) {
        state.gun ??= newGroundGun(mount.rules);
        const at = camera(place.x, place.y + mount.forward, baseOf(id) + mount.height);
        const rules = { ...mount.rules, interval: mount.rules.interval / pacingRules.groundRate };
        const { fan } = stepGroundGun(state.gun, at, seconds, sim.ship, rules, false);
        const reach = mount.muzzle * streetScale(place.y, baseOf(id) + mount.height);
        const { angle } = state.gun;
        for (const heading of fan ?? [])
          sim.fire(at.x + reach * Math.cos(angle), at.y + reach * Math.sin(angle), heading, rules.shotSpeed);
      }
      if (state.sam && stepSam(state.sam, seconds, state.y, false)) {
        const from = camera(place.x, place.y, 29);
        const start = { x: from.x, y: climbRules.diveY, vx: 0, vy: samMissile.speed };
        state.missiles.push({ ...start, age: 0, climb: 0, from, aimX: from.x });
      }
      for (const missile of state.missiles) stepMissile(missile, seconds, sim.ship);
      state.missiles = state.missiles.filter((missile) => !cruiseGone(missile.x, missile.y));
    },
    draw(_c: unknown, inkLike: unknown, state: GroundState, p: P, sim: Firing, time: number) {
      apply(id, p);
      const ink = inkLike as GroundInk;
      const place = placed(id, state.down, state.age);
      const base = baseOf(id);
      const { gun: mount } = groundKinds[kind];
      if (mount && state.gun && state.gun.charge >= 0) {
        const at = streetCamera(sim.ship.x)(place.x, place.y + mount.forward, base + mount.height);
        ink.lineStyle(1, 0xff9850, 0.45);
        ink.lineBetween(at.x, at.y, at.x + 500 * Math.cos(state.gun.angle), at.y + 500 * Math.sin(state.gun.angle));
      }
      const entry = { time: 0, kind, x: across[id] ?? 0 };
      const { gun, sam, roll, age, down } = state;
      const unit = { entry, hp: 1, base, y: down, roll, gun, sam, age, livery: liveryOf(kind, 0), sinceHit: Infinity };
      drawUnit(ink, unit, place, time, sim.ship.x);
      for (const missile of state.missiles) drawMissile(ink, missile);
    },
  };
});
