// Enemy behavior editor for Surrender. Art and default sizes come from the game's own modules;
// the flight and attack rules are restated here with every constant exposed as a parameter.
import { hullDesign, hullBox, textureFrame, paintHull, type HullKind } from "../../src/hull-art";
import { drawAirframe, drawBastionBase, drawBastionTurret } from "../../src/enemy-art";
import { enemyWidths, defaultSpeeds, type ReaperLane } from "../../src/encounters";
import { beamDelta, beamOutline, wardenCoreShare, wardenNoseDepth } from "../../src/beam-delta";
import {
  firstStalkerWave,
  stalkerFanAngles,
  stalkerFirstCooldown,
  stalkerMuzzleDrop,
  stalkerParams,
  stalkerPosition,
  stalkerRulesFrom,
  stalkerStartScale,
  stalkerWaveSeconds,
} from "../../src/stalker";
import {
  firstStrikerDirection,
  strikerFireFloor,
  strikerFirstCooldown,
  strikerGoneY,
  strikerLane,
  strikerMuzzleDrop,
  strikerParams,
  strikerPosition,
  strikerRulesFrom,
  strikerWaveSeconds,
} from "../../src/striker";
import { raiderEntrySeconds, raiderParams, raiderPosition, raiderRulesFrom, raiderShotAngles } from "../../src/raider";
import {
  bastionGunOffset,
  bastionMuzzle,
  bastionParams,
  bastionRecoil,
  bastionRulesFrom,
  newBastionGun,
  stepBastionGun,
} from "../../src/bastion";
import {
  newSuperWardenState,
  stepSuperWarden,
  superWardenMuzzleShare,
  superWardenNose,
  superWardenParams,
  superWardenPosition,
  superWardenRulesFrom,
  superWardenStage,
  curtainGuideDrop,
  podLaunches,
  turretShots,
  type PodLaunch,
  type TurretShot,
} from "../../src/super-warden";
import {
  drawSuperWardenParts,
  superWardenDrawnWidth,
  superWardenTurrets,
  turnTurret,
  turretRest,
} from "../../src/super-warden-art";
import {
  newPatrolState,
  patrolLaunch,
  patrolMuzzleShare,
  patrolParams,
  patrolPosition,
  patrolRulesFrom,
  stepPatrol,
} from "../../src/patrol-warden";
import { carrierParams, carrierRulesFrom, carrierX } from "../../src/carrier";
import {
  frigateFlareSeconds,
  frigateLauncherDrop,
  frigateLauncherOffsets,
  frigateParams,
  frigatePosition,
  frigateReadyToFire,
  frigateRulesFrom,
  frigateSalvoAngles,
} from "../../src/frigate";
import {
  reaperBladeAngle,
  reaperBladeCone,
  reaperBladeDeploy,
  reaperDrift,
  reaperEntryOffset,
  reaperFirstCooldown,
  reaperLanes,
  reaperMuzzleDrop,
  reaperParams,
  reaperRulesFrom,
  reaperShown,
  reaperStriking,
  stepReaper,
  type ReaperState,
} from "../../src/reaper";
import { drawCloak } from "../../src/reaper-cloak";
import {
  scoutFanAngles,
  scoutOnScreen,
  scoutParams,
  scoutPosition,
  scoutProgress,
  scoutRulesFrom,
  scoutEntryProgress,
} from "../../src/scout";
import { clamp, type P } from "./paths";
import { groundDefs } from "./ground";
import { measurementGuides, type Guide } from "./guides";
import { parseTuneSummary } from "./tune-import";

declare const BUILD: string;
const W = 360,
  H = 480,
  KEY = "surrender.enemyBehavior.v1";
const $ = (id: string) => document.getElementById(id)!;
const hex = (c: number) => "#" + c.toString(16).padStart(6, "0");

// A stand-in for Phaser's Graphics over a 2D canvas, covering what enemy-art.ts calls.
class Ink {
  constructor(public c: CanvasRenderingContext2D) {}
  fillStyle(color: number, a = 1) {
    this.c.fillStyle = hex(color);
    this.fa = a;
    return this;
  }
  lineStyle(w: number, color: number, a = 1) {
    this.c.lineWidth = w;
    this.c.strokeStyle = hex(color);
    this.la = a;
    return this;
  }
  fa = 1;
  la = 1;
  private path(p: { x: number; y: number }[], close?: boolean) {
    const c = this.c;
    c.beginPath();
    p.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
    if (close) c.closePath();
  }
  fillPoints(p: { x: number; y: number }[], close?: boolean) {
    this.path(p, close);
    this.c.globalAlpha = this.fa;
    this.c.fill();
    this.c.globalAlpha = 1;
    return this;
  }
  strokePoints(p: { x: number; y: number }[], close?: boolean) {
    this.path(p, close);
    this.c.globalAlpha = this.la;
    this.c.stroke();
    this.c.globalAlpha = 1;
    return this;
  }
  fillCircle(x: number, y: number, r: number) {
    const c = this.c;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.globalAlpha = this.fa;
    c.fill();
    c.globalAlpha = 1;
    return this;
  }
  strokeCircle(x: number, y: number, r: number) {
    const c = this.c;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.globalAlpha = this.la;
    c.stroke();
    c.globalAlpha = 1;
    return this;
  }
  lineBetween(a: number, b: number, x: number, y: number) {
    return this.strokePoints([
      { x: a, y: b },
      { x, y },
    ]);
  }
  strokeRect(x: number, y: number, w: number, h: number) {
    this.c.globalAlpha = this.la;
    this.c.strokeRect(x, y, w, h);
    this.c.globalAlpha = 1;
    return this;
  }
  fillRect(x: number, y: number, w: number, h: number) {
    this.c.globalAlpha = this.fa;
    this.c.fillRect(x, y, w, h);
    this.c.globalAlpha = 1;
    return this;
  }
}

const hullCache = new Map<string, HTMLCanvasElement>();
/** The drawn height of a hull `width` pixels wide, as `hull` draws it and the game sizes its sprite. */
function hullHeight(kind: HullKind, width: number) {
  const design = hullDesign(kind),
    box = hullBox(design);
  return textureFrame(design).halfHeight * 2 * (width / (box.right - box.left));
}

function hull(
  c: CanvasRenderingContext2D,
  kind: HullKind,
  width: number,
  x: number,
  y: number,
  flip = false,
  stage = 0,
) {
  const scale = c.getTransform().a,
    key = `${kind}|${Math.round(width)}|${stage}|${scale.toFixed(2)}`;
  let img = hullCache.get(key);
  const design = hullDesign(kind, stage),
    box = hullBox(design),
    frame = textureFrame(design);
  const unit = width / (box.right - box.left);
  if (!img) {
    img = document.createElement("canvas");
    img.width = Math.ceil(frame.halfWidth * 2 * unit * scale);
    img.height = Math.ceil(frame.halfHeight * 2 * unit * scale);
    paintHull(img.getContext("2d")!, design, unit * scale, false, 1 / (unit * scale));
    if (hullCache.size > 60) hullCache.clear();
    hullCache.set(key, img);
  }
  const w = frame.halfWidth * 2 * unit,
    h = frame.halfHeight * 2 * unit;
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  c.drawImage(img, -w / 2, -h / 2, w, h);
  c.restore();
}

type Shot = { x: number; y: number; vx: number; vy: number; missile?: boolean };
type Sim = {
  shots: Shot[];
  ship: { x: number; y: number };
  health: number;
  fire(x: number, y: number, a: number, speed: number, missile?: boolean): void;
};
type Param = {
  key: string;
  label: string;
  group: "Body" | "Flight" | "Attack" | "Fear";
  min: number;
  max: number;
  step: number;
  def: number;
  unit?: string;
  choices?: string[];
};
type Def = {
  id: string;
  name: string;
  blurb: string;
  loop: (p: P) => number;
  rage?: boolean;
  /** A ground enemy, driven and drawn by ./ground.ts. */
  ground?: boolean;
  params: Param[];
  init(): any;
  step(s: any, dt: number, p: P, sim: Sim): void;
  pos(s: any, p: P, age: number): { x: number; y: number }[];
  /** Draw the path preview of every ship `pos` returns, not only the first. */
  allPaths?: boolean;
  draw(c: CanvasRenderingContext2D, ink: Ink, s: any, p: P, sim: Sim, t: number): void;
};
const R = (
  key: string,
  label: string,
  group: Param["group"],
  def: number,
  min: number,
  max: number,
  step: number,
  unit = "",
): Param => ({ key, label, group, def, min, max, step, unit });
const body = (kind: keyof typeof enemyWidths, hp: number, hpMax = 20) => [
  R("width", "Size (drawn width)", "Body", enemyWidths[kind], 12, 96, 2, "px"),
  R("hp", "Hit points (a cannon bolt deals 1, a missile 3)", "Body", hp, 1, hpMax, 1),
  R("speed", "Flight speed multiplier", "Flight", defaultSpeeds[kind], 0.5, 2.5, 0.05, "×"),
];
/** The lanes the tool's Reapers fly: the middle alone, or both sides as the twins. */
const reaperLanesFor = (p: P): ReaperLane[] => (p.formation === 1 ? [-1, 1] : [0]);

/** One Reaper with its blade, as the game draws it. */
function drawReaper(ink: Ink, s: any, p: P, sim: Sim, t: number) {
  const rules = reaperRulesFrom(p);
  if (s.attack === 1) {
    const [a, b] = reaperBladeCone(s.aim, rules);
    const pts = [
      { x: s.x, y: s.y },
      ...Array.from({ length: 17 }, (_, i) => ({
        x: s.x + rules.bladeLength * Math.cos(a + ((b - a) * i) / 16),
        y: s.y + rules.bladeLength * Math.sin(a + ((b - a) * i) / 16),
      })),
    ];
    ink.fillStyle(0xff7437, 0.15).fillPoints(pts, true);
    ink.lineStyle(1, 0xffa36c, 0.8).strokePoints(pts, true);
  }
  const sweepA = reaperBladeAngle(s.aim, s.attackAge, rules);
  if (s.attack === 2)
    for (const [w, col, al] of [
      [26, 0xff5a2a, 0.35],
      [14, 0xff9b46, 0.9],
      [5, 0xfff4bf, 1],
    ] as const) {
      const dx = Math.cos(sweepA),
        dy = Math.sin(sweepA),
        nx = -dy,
        ny = dx;
      ink.fillStyle(col, al).fillPoints(
        [
          { x: s.x + nx * w * 0.2, y: s.y + ny * w * 0.2 },
          { x: s.x + dx * rules.bladeLength + (nx * w) / 2, y: s.y + dy * rules.bladeLength + (ny * w) / 2 },
          { x: s.x + dx * rules.bladeLength - (nx * w) / 2, y: s.y + dy * rules.bladeLength - (ny * w) / 2 },
          { x: s.x - nx * w * 0.2, y: s.y - ny * w * 0.2 },
        ],
        true,
      );
    }
  const shown = reaperShown(s, rules);
  drawCloak(ink as any, s.x, s.y, p.width, t, (1 - shown) * (rules.shimmer / 100));
  if (shown <= 0) return;
  const deploy = reaperBladeDeploy(s, rules);
  drawAirframe(
    ink as any,
    "reaper",
    s.x,
    s.y,
    p.width,
    0,
    deploy,
    sim.health,
    t,
    false,
    shown,
    s.attack === 2 ? sweepA : s.attack === 1 ? s.aim : undefined,
  );
  bar(ink, s.x, s.y - p.width * 0.6, 80, sim.health);
}

const aimAt = (sim: Sim, x: number, y: number) => Math.atan2(sim.ship.y - y, sim.ship.x - x);
const bar = (ink: Ink, x: number, y: number, w: number, f: number) => {
  ink.fillStyle(0x452e34).fillRect(x - w / 2, y, w, 4);
  ink.fillStyle(0xdba17b).fillRect(x - w / 2, y, w * f, 4);
};

const defs: Def[] = [
  {
    id: "scout",
    name: "Scout flight",
    blurb: "Small fighters that cross the screen in a line. The leader fires one fan.",
    loop: (p) => {
      const rules = scoutRulesFrom(p);
      return 400 / (Math.min(rules.rateLeft, rules.rateRight) * p.speed) + p.count * p.spacing + 1;
    },
    params: [
      // Size, speed, the flight and the district's bend belong to the encounter table and the route;
      // the rest are the scouts' own rules, shared with the game.
      R("width", "Size (drawn width)", "Body", enemyWidths.scout, 12, 96, 2, "px"),
      R("count", "Ships in the flight", "Body", 5, 1, 8, 1),
      { ...R("side", "Enters from", "Flight", 0, 0, 1, 1), choices: ["Left", "Right"] },
      R("speed", "Flight speed multiplier", "Flight", defaultSpeeds.scout, 0.5, 2.5, 0.05, "×"),
      R("spacing", "Gap between ships", "Flight", 0.3, 0.1, 1, 0.02, "s"),
      R("bend", "Curve of the path (district sets 1 to 1.9)", "Flight", 1.4, -2.5, 2.5, 0.1),
      R("arcs", "Waves in the path", "Flight", 1, 1, 3, 1),
      R("depth", "Height on screen (district sets 0 to -66)", "Flight", -24, -80, 60, 2, "px"),
      ...(scoutParams as Param[]),
    ],
    init: () => ({ age: 0, fired: false }),
    pos(s, p, age) {
      const rules = scoutRulesFrom(p);
      const fromRight = p.side === 1;
      const course = { bend: p.bend, arcs: p.arcs, depth: p.depth };
      return Array.from({ length: p.count }, (_, i) => scoutProgress((age - i * p.spacing) * p.speed, fromRight, rules))
        .filter((progress) => progress >= scoutEntryProgress && scoutOnScreen(progress))
        .map((progress) => scoutPosition(progress, fromRight, course));
    },
    step(s, dt, p, sim) {
      const rules = scoutRulesFrom(p);
      const fromRight = p.side === 1;
      s.age += dt;
      const progress = scoutProgress(s.age * p.speed, fromRight, rules);
      const l = scoutPosition(progress, fromRight, { bend: p.bend, arcs: p.arcs, depth: p.depth });
      if (!s.fired && s.age >= rules.fanDelay && scoutOnScreen(progress)) {
        s.fired = true;
        if (Math.hypot(l.x - sim.ship.x, l.y - sim.ship.y) >= rules.safe)
          for (const a of scoutFanAngles(aimAt(sim, l.x, l.y), rules)) sim.fire(l.x, l.y, a, rules.shotSpeed);
      }
    },
    draw(c, ink, s, p) {
      for (const q of this.pos(s, p, s.age)) hull(c, "scout", p.width, q.x, q.y, p.side === 1);
    },
  },
  {
    id: "raider",
    name: "Raider",
    blurb: "Weaves down the middle firing single fast shots, then retreats.",
    loop: (p) => p.duration / p.speed,
    params: [
      // Size and speed come from the game's encounter table; the rest are the raider's own rules.
      ...body("raider", 0).filter((q) => q.key !== "hp"),
      ...(raiderParams as Param[]),
    ],
    init: () => ({ age: 0, cd: -1 }),
    pos: (s, p, age) => [raiderPosition(age * p.speed, false, raiderRulesFrom(p))],
    step(s, dt, p, sim) {
      const rules = raiderRulesFrom(p);
      if (s.cd < 0) s.cd = rules.firstShot;
      s.age += dt;
      s.cd -= dt;
      const q = raiderPosition(s.age * p.speed, false, rules);
      // As in the game, the raider holds fire until it has dropped onto the screen.
      if (s.cd <= 0 && s.age >= raiderEntrySeconds) {
        s.cd += rules.interval;
        for (const a of raiderShotAngles(aimAt(sim, q.x, q.y), rules)) sim.fire(q.x, q.y, a, rules.shotSpeed);
      }
    },
    draw(c, ink, s, p) {
      const q = raiderPosition(s.age * p.speed, false, raiderRulesFrom(p));
      hull(c, "raider", p.width, q.x, q.y);
    },
  },
  {
    id: "carrier",
    name: "Carrier",
    blurb: "Crosses the screen once without firing. It drops a weapon chip when destroyed.",
    loop: (p) => 460 / (carrierRulesFrom(p).rate * p.speed),
    params: [
      // Size and speed come from the game's encounter table; the rest are the carrier's own rules.
      ...body("carrier", 0).filter((q) => q.key !== "hp"),
      ...(carrierParams as Param[]),
      { ...R("side", "Enters from", "Flight", 1, 0, 1, 1), choices: ["Left", "Right"] },
    ],
    init: () => ({ age: 0 }),
    pos: (s, p, age) => {
      const rules = carrierRulesFrom(p);
      const x = carrierX(age * p.speed, p.width, rules);
      return [{ x: p.side === 1 ? x : 360 - x, y: rules.height }];
    },
    step(s, dt) {
      s.age += dt;
    },
    draw(c, ink, s, p) {
      const q = this.pos(s, p, s.age)[0];
      hull(c, "carrier", p.width, q.x, q.y, p.side !== 1);
    },
  },
  {
    id: "frigate",
    name: "Frigate",
    blurb: "Patrols the top of the screen and launches salvos of missiles.",
    loop: (p) => p.duration / p.speed,
    params: [
      // Size and speed come from the game's encounter table; the rest are the frigate's own rules.
      ...body("frigate", 0).filter((q) => q.key !== "hp"),
      ...(frigateParams as Param[]),
    ],
    init: () => ({ age: 0, cd: -1, ign: 0, aim: 0 }),
    pos: (s, p, age) => [frigatePosition(age * p.speed, false, frigateRulesFrom(p))],
    step(s, dt, p, sim) {
      const rules = frigateRulesFrom(p);
      if (s.cd < 0) s.cd = rules.firstSalvo;
      s.age += dt;
      s.cd -= dt;
      const q = frigatePosition(s.age * p.speed, false, rules);
      if (s.ign > 0) {
        s.ign -= dt;
        if (s.ign <= 0) {
          const offsets = frigateLauncherOffsets(rules);
          frigateSalvoAngles(s.aim, rules).forEach((a, i) =>
            sim.fire(q.x + offsets[i], q.y + frigateLauncherDrop, a, rules.missileSpeed, true),
          );
        }
      }
      // As in the game, the frigate holds fire until it has finished entering.
      if (s.cd <= 0 && frigateReadyToFire(s.age, rules)) {
        s.cd += rules.interval;
        s.ign = frigateFlareSeconds(rules);
        s.aim = aimAt(sim, q.x, q.y);
      }
    },
    draw(c, ink, s, p) {
      const rules = frigateRulesFrom(p);
      const q = frigatePosition(s.age * p.speed, false, rules);
      hull(c, "frigate", p.width, q.x, q.y);
      if (s.ign > 0)
        for (const offset of frigateLauncherOffsets(rules))
          ink.fillStyle(0xffa43a, 0.9).fillCircle(q.x + offset, q.y + frigateLauncherDrop, 3);
    },
  },
  {
    id: "striker",
    name: "Striker squadron",
    blurb: "A fast vee of interceptors that weaves down the screen, fires single shots and leaves by the foot of it.",
    // The game's own squadron timing, so the preview matches the game's pace.
    loop: (p) => strikerWaveSeconds(p.speed, strikerRulesFrom(p)),
    params: [
      // Size and speed come from the game's encounter table; the rest are the striker's own rules.
      ...body("striker", 0).filter((q) => q.key !== "hp"),
      ...(strikerParams as Param[]),
    ],
    init: () => ({ age: 0, cd: null as number[] | null }),
    pos: (s, p, age) => {
      const rules = strikerRulesFrom(p);
      // Squadrons alternate sides as in the game, starting with the game's first.
      const direction = (s.loops ?? 0) % 2 ? -firstStrikerDirection : firstStrikerDirection;
      return Array.from({ length: rules.count }, (_, i) =>
        strikerPosition(age * p.speed, strikerLane(i, rules), direction, rules),
      ).filter(({ y }) => y < strikerGoneY);
    },
    step(s, dt, p, sim) {
      const rules = strikerRulesFrom(p);
      s.cd ??= Array.from({ length: 9 }, (_, i) => strikerFirstCooldown(i, rules));
      s.age += dt;
      this.pos(s, p, s.age).forEach((q: any, i: number) => {
        s.cd[i] -= dt;
        if (s.cd[i] <= 0 && q.entry >= 1 && q.exit === 0 && q.x > 0 && q.x < 360 && q.y > 0 && q.y < strikerFireFloor) {
          s.cd[i] = rules.interval;
          sim.fire(q.x, q.y + strikerMuzzleDrop, aimAt(sim, q.x, q.y), rules.shotSpeed);
        }
      });
    },
    draw(c, ink, s, p, sim, t) {
      for (const q of this.pos(s, p, s.age)) drawAirframe(ink as any, "striker", q.x, q.y, p.width, 0, 1, 1, t, false);
    },
  },
  {
    id: "stalker",
    name: "Stalkers",
    blurb: "Valley hunters that rise from the street, hold beside you and fire tight fans.",
    // The game's own wave timing, so the preview never cuts a wave short or plays it longer than the game.
    loop: (p) => stalkerWaveSeconds(p.speed, stalkerRulesFrom(p)),
    params: [
      // Size and speed come from the game's encounter table; the rest are the stalker's own rules.
      ...body("stalker", 0).filter((q) => q.key !== "hp"),
      ...(stalkerParams as Param[]),
    ],
    init: () => ({ age: 0, cd: null as number[] | null }),
    pos: (s, p, age) =>
      Array.from({ length: p.count }, (_, i) =>
        stalkerPosition(age, i, firstStalkerWave + (s.loops ?? 0), p.speed, stalkerRulesFrom(p)),
      ).filter((q) => q.age >= 0 && q.age < p.duration),
    step(s, dt, p, sim) {
      const rules = stalkerRulesFrom(p);
      s.cd ??= Array.from({ length: 5 }, (_, i) => stalkerFirstCooldown(i, rules));
      s.age += dt;
      for (let i = 0; i < rules.count; i++) {
        const q = stalkerPosition(s.age, i, firstStalkerWave + (s.loops ?? 0), p.speed, rules);
        if (q.age < rules.approach || q.age >= rules.duration) continue;
        s.cd[i] -= dt;
        if (s.cd[i] <= 0 && q.exit === 0 && q.x > 0 && q.x < 360) {
          s.cd[i] = rules.interval;
          for (const a of stalkerFanAngles(aimAt(sim, q.x, q.y), rules))
            sim.fire(q.x, q.y + stalkerMuzzleDrop, a, rules.shotSpeed);
        }
      }
    },
    draw(c, ink, s, p, sim, t) {
      for (const q of this.pos(s, p, s.age) as any[]) {
        const k = stalkerStartScale + (1 - stalkerStartScale) * q.z;
        ink.fillStyle(0, 0.25);
        c.globalAlpha = 0.25;
        c.beginPath();
        c.ellipse(q.x + q.side * (1 - q.z) * 25, q.y + 25 + q.z * 30, (p.width * k) / 2, 6 * k, 0, 0, 7);
        c.fillStyle = "#000";
        c.fill();
        c.globalAlpha = 1;
        drawAirframe(
          ink as any,
          "stalker",
          q.x,
          q.y,
          p.width * k,
          0,
          clamp((k - stalkerStartScale) / (1 - stalkerStartScale), 0, 1),
          1,
          t,
          false,
          0.45 + 0.55 * q.z,
        );
      }
    },
  },
  {
    id: "guns",
    name: "Roof guns",
    blurb: "Twin turrets on valley towers. They turn toward you, charge, then fire a fan.",
    loop: (p) => (p.scroll > 0 ? Math.min(12, 520 / p.scroll) : 12),
    params: [
      // The scroll speed is the tool's own: in the game the roof moves with the valley.
      R("scroll", "Base speed (the roof scrolls down the screen)", "Flight", 104, 0, 208, 4, "px/s"),
      ...(bastionParams as Param[]),
    ],
    init: () => ({ age: 0, g: null as any }),
    pos: (s, p, age) => [{ x: 180, y: -20 + p.scroll * age }],
    step(s, dt, p, sim) {
      const rules = bastionRulesFrom(p);
      s.g ??= [0, 1].map((i) => newBastionGun(i, rules));
      s.age += dt;
      const y = -20 + p.scroll * s.age;
      s.g.slice(0, rules.guns).forEach((g: any, i: number) => {
        const gx = 180 + bastionGunOffset(i, rules);
        const step = stepBastionGun(g, gx, y, dt, sim.ship, rules);
        for (const a of step.fan ?? [])
          sim.fire(gx + bastionMuzzle * Math.cos(g.angle), y + bastionMuzzle * Math.sin(g.angle), a, rules.shotSpeed);
      });
    },
    draw(c, ink, s, p) {
      const y = -20 + p.scroll * s.age;
      c.fillStyle = "#2a2140";
      c.strokeStyle = "#e3a45c";
      c.lineWidth = 1.5;
      c.fillRect(86, y - 60, 188, 48);
      c.strokeRect(86, y - 60, 188, 48);
      drawBastionBase(ink as any, 180, y, true);
      const rules = bastionRulesFrom(p);
      (s.g ?? []).slice(0, rules.guns).forEach((g: any, i: number) => {
        const gx = 180 + bastionGunOffset(i, rules);
        if (g.charge >= 0)
          ink
            .lineStyle(1, 0xff9850, 0.45)
            .lineBetween(gx, y, gx + 500 * Math.cos(g.angle), y + 500 * Math.sin(g.angle));
        drawBastionTurret(ink as any, gx, y, g.angle, 1, g.charge, bastionRecoil(g, rules));
      });
    },
  },
  {
    id: "patrol",
    name: "Warden patrol",
    blurb: "A mid-boss that sweeps in a figure of eight and fires wide fans. It speeds up as it takes damage.",
    loop: () => 16,
    rage: true,
    params: [
      // The width is the tool's own: the game draws the patrol 120 px wide.
      R("width", "Size (drawn width)", "Body", 120, 60, 200, 4, "px"),
      ...(patrolParams as Param[]),
    ],
    // `s` follows src/patrol-warden.ts, plus where the Warden is.
    init: () => ({ ...newPatrolState(), ...patrolLaunch }),
    pos(s, p, age) {
      const rules = patrolRulesFrom(p);
      return [patrolPosition(age * rules.pace, age, rules)];
    },
    step(s, dt, p, sim) {
      const rules = patrolRulesFrom(p);
      if (s.age === 0) s.cooldown = rules.firstShot;
      const drop = hullHeight("warden", p.width) * patrolMuzzleShare;
      const step = stepPatrol(s, dt, sim.health, sim.ship, drop, rules);
      s.x = step.x;
      s.y = step.y;
      for (const a of step.fan ?? []) sim.fire(s.x, s.y + drop, a, rules.shotSpeed);
    },
    draw(c, ink, s, p, sim) {
      hull(c, "warden", p.width, s.x, s.y, false, Math.min(3, Math.floor(4 * (1 - sim.health))));
      bar(ink, s.x, s.y - p.width * 0.36, 120, sim.health);
    },
  },
  {
    id: "reaper",
    name: "Reaper",
    blurb:
      "Hunts you with fans, then closes in and sweeps a blade. Fly it alone, as in the valley, or as the Crown Gate twins.",
    loop: () => 20,
    rage: true,
    allPaths: true,
    params: [
      // The width is the tool's own: the game draws every Reaper 80 px wide.
      R("width", "Size (drawn width)", "Body", 80, 40, 140, 4, "px"),
      {
        ...R("formation", "Flies as", "Flight", 0, 0, 1, 1),
        choices: ["One Reaper (Lower Valley)", "Twins (Crown Gate)"],
      },
      ...(reaperParams as Param[]),
    ],
    // Each Reaper keeps its own state, as src/handlers/reaper-handler.ts does: `s.attack` and
    // friends follow src/reaper.ts, and the twins take turns to strike.
    init: () => ({ age: 0, ships: null }),
    pos(s, p, age) {
      const rules = reaperRulesFrom(p);
      return reaperLanesFor(p).map((lane) => {
        // Cloaked, it drifts at half its pace.
        const slow = Math.min(age, Math.max(0, rules.cloak - rules.reveal)) / 2;
        const drift = reaperDrift(lane, (age - slow) * rules.pace, rules);
        return { x: drift.x, y: drift.y - reaperEntryOffset(age, rules) };
      });
    },
    step(s, dt, p, sim) {
      const rules = reaperRulesFrom(p);
      s.ships ??= reaperLanesFor(p).map((lane) => {
        const { x } = reaperDrift(lane, 0, rules);
        return {
          lane,
          age: 0,
          phase: 0,
          cooldown: reaperFirstCooldown(lane, rules),
          attack: 0,
          attackAge: 0,
          volley: 0,
          aim: 0,
          x,
          y: -100,
        };
      });
      s.age += dt;
      for (const ship of s.ships) {
        const waits = s.ships.some((other: ReaperState) => other !== ship && reaperStriking(other));
        const step = stepReaper(ship, ship, dt, ship.lane, sim.health, sim.ship, rules, waits);
        for (const a of step.fan ?? []) sim.fire(ship.x, ship.y + reaperMuzzleDrop, a, rules.shotSpeed);
      }
    },
    draw(c, ink, st, p, sim, t) {
      for (const s of st.ships ?? []) drawReaper(ink, s, p, sim, t);
    },
  },
  {
    id: "boss",
    name: "Super Warden",
    blurb:
      "The boss. Fans at first, then fans and curtains, then fans, curtains and a sweeping beam. Set Health shown to see each stage.",
    loop: () => 30,
    rage: true,
    params: [
      // The width is the tool's own: the game draws the Super Warden 300 px wide.
      R("width", "Size (drawn width)", "Body", 300, 160, 340, 10, "px"),
      ...(superWardenParams as Param[]),
    ],
    // `s` follows src/super-warden.ts, plus where the boss is (the gallery frames it there) and
    // the last step, which the drawing shows.
    init: () => ({
      ...newSuperWardenState(),
      x: 180,
      y: -90,
      last: null as any,
      shots: [] as TurretShot[],
      sinceFired: Infinity,
      launches: [] as PodLaunch[],
      sinceLaunched: Infinity,
      turrets: superWardenTurrets.map(() => turretRest),
    }),
    pos(s, p, age) {
      const rules = superWardenRulesFrom(p);
      return [superWardenPosition(age * rules.pace, age, rules)];
    },
    step(s, dt, p, sim) {
      const rules = superWardenRulesFrom(p);
      if (s.age === 0) s.next = rules.firstShot;
      const geometry = {
        muzzleDrop: p.width * superWardenMuzzleShare,
        coreRise: p.width * wardenNoseDepth,
      };
      const step = stepSuperWarden(s, dt, sim.health, sim.ship, geometry, rules);
      s.last = step;
      s.x = step.x;
      s.y = step.y;
      const scale = p.width / superWardenDrawnWidth;
      const barrage = s.attack === "barrage";
      const volley = step.volley ?? [];
      s.shots = barrage ? [] : turretShots(volley, step.muzzle, s.range, step, scale);
      s.launches = barrage ? podLaunches(volley, step, scale) : [];
      s.sinceFired = step.fire && !barrage ? 0 : s.sinceFired + dt;
      s.sinceLaunched = step.fire && barrage ? 0 : s.sinceLaunched + dt;
      s.turrets = s.turrets.map((angle: number, index: number) => {
        const mount = superWardenTurrets[index],
          shot = s.shots.find((one: TurretShot) => one.turret === index);
        const target = shot?.angle ?? Math.atan2(sim.ship.y - step.y - mount.y, sim.ship.x - step.x - mount.x);
        return turnTurret(angle, target, dt);
      });
      if (!step.fire) return;
      for (const shot of s.shots) sim.fire(shot.x, shot.y, shot.angle, rules.shotSpeed);
      // The preview's missiles fly straight down their lanes; the game's spread to them from the tubes.
      for (const { x, mouth } of s.launches) sim.fire(x, mouth.y, Math.PI / 2, rules.shotSpeed, true);
    },
    draw(c, ink, s, p, sim) {
      const step = s.last;
      if (!step) return;
      const rules = superWardenRulesFrom(p);
      const warning = step.volley && !step.fire ? Math.max(0, 1 - (s.next - s.age) / rules.warn) : 0;
      hull(c, "superWarden", p.width, step.x, step.y, false, Math.min(3, Math.floor(4 * (1 - sim.health))));
      drawSuperWardenParts(ink, step, p.width / superWardenDrawnWidth, {
        turrets: s.turrets,
        warning: s.shots.length ? warning : 0,
        sinceFired: s.sinceFired,
        podWarning: s.launches.length ? warning : 0,
        sinceLaunched: s.sinceLaunched,
        nose: superWardenNose(s, rules),
        firing: step.beam?.width !== undefined,
        time: s.age,
        hit: false,
      });
      ink.fillStyle(0x452b33).fillRect(12, 10, 336, 6);
      ink
        .fillStyle(superWardenStage(sim.health, rules) === 2 ? 0xff6948 : 0xd98b73)
        .fillRect(12, 10, 336 * sim.health, 6);
      // The beam flares from the core's width to full width 120 px past the nose, as in the game.
      const delta = beamDelta(p.width * wardenCoreShare, rules.beamWidth, p.width * wardenNoseDepth + 120);
      const beam = step.beam;
      if (beam) {
        const dx = Math.cos(beam.angle),
          dy = Math.sin(beam.angle);
        if (beam.width === undefined) {
          const band = beamOutline(beam.core, dx, dy, 0, 650, rules.beamWidth, delta);
          ink.fillStyle(0xff5145, 0.18).fillPoints(band, true);
          ink
            .lineStyle(1, 0xff9b75, 0.8)
            .strokePoints(band.slice(0, band.length / 2))
            .strokePoints(band.slice(band.length / 2));
          ink.lineStyle(3, 0xffcf85).strokeCircle(beam.core.x, beam.core.y, 10 + beam.age * 12);
        } else
          for (const [k, col, al] of [
            [1.3, 0xff2030, 0.15],
            [1, 0xff3040, 0.7],
            [0.78, 0xff5b51, 1],
            [0.52, 0xffb46e, 1],
            [0.26, 0xfff4d6, 1],
          ] as const)
            ink.fillStyle(col, al).fillPoints(beamOutline(beam.core, dx, dy, 0, 650, beam.width * k, delta), true);
      }
      const lanes = s.launches.map(({ x }: PodLaunch) => ({ x, y: step.y + curtainGuideDrop, angle: Math.PI / 2 }));
      for (const { x, y, angle } of [...s.shots, ...lanes])
        ink.lineStyle(1, 0xff528c, 0.55).lineBetween(x, y, x + Math.cos(angle) * 550, y + Math.sin(angle) * 550);
    },
  },
  ...(groundDefs as Def[]),
];

// ---------- base speed ----------
// Base speed is the enemy's average travel speed along its path, in playfield pixels per second,
// before the tuning multiplier. Scouts, the carrier, roof guns and
// ground enemies already have a literal one.
const modeOf = (d: Def) =>
  d.ground || ["scout", "carrier", "guns"].includes(d.id)
    ? "none"
    : d.params.some((q) => q.key === "speed")
      ? "speed"
      : "pace";
// Read before the base speed sliders below are added: they bring a "speed" to enemies whose path has only a pace.
const modes = new Map(defs.map((d) => [d.id, modeOf(d)]));
const mode = (d: Def) => modes.get(d.id)!;
function average(d: Def, q: P) {
  const L = d.loop(q),
    n = 400;
  let len = 0,
    time = 0,
    prev: { x: number; y: number } | undefined;
  for (let i = 0; i <= n; i++) {
    const at = d.pos(d.init(), q, (L * i) / n)[0];
    if (at && prev) {
      len += Math.hypot(at.x - prev.x, at.y - prev.y);
      time += L / n;
    }
    prev = at;
  }
  return time ? len / time : 0;
}
const neutral = (d: Def, q: P): P => (mode(d) === "speed" ? { ...q, speed: 1 } : q);
for (const d of defs) {
  if (mode(d) === "none") continue;
  const base = Object.fromEntries(d.params.map((q) => [q.key, q.def]));
  const v = Math.round(average(d, neutral(d, base)));
  const at = d.params.findIndex((q) => q.group === "Flight");
  d.params.splice(
    at,
    0,
    R(
      "baseSpeed",
      "Base speed (average along its path)",
      "Flight",
      v,
      Math.max(5, Math.round(v / 4)),
      Math.round(v * 3),
      1,
      "px/s",
    ),
  );
  if (mode(d) === "pace")
    d.params.splice(at + 1, 0, R("speed", "Flight speed multiplier", "Flight", 1, 0.5, 2.5, 0.05, "×"));
}
/** The values the preview flies: base speed and the multiplier folded into the path's own pace. */
function effective(d: Def, q: P): P {
  const m = mode(d);
  if (m === "none") return q;
  const k = q.baseSpeed / Math.max(1, Math.round(average(d, neutral(d, { ...q, speed: 1 }))));
  return m === "speed" ? { ...q, speed: q.speed * k } : { ...q, pace: q.pace * k * q.speed };
}

// ---------- state ----------
let saved: Record<string, P> = {};
try {
  saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
} catch {
  saved = {};
}
const values = (d: Def): P =>
  Object.fromEntries(
    d.params.map((q) => [
      q.key,
      typeof saved[d.id]?.[q.key] === "number" ? clamp(saved[d.id][q.key], q.min, q.max) : q.def,
    ]),
  );
const store = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* editing still works without storage */
  }
};
const changed = (d: Def) => d.params.filter((q) => values(d)[q.key] !== q.def);
const show = (q: Param, v: number) =>
  q.choices
    ? q.choices[v]
    : `${+v.toFixed(2)}${q.unit ? (q.unit === "×" || q.unit === "°" || q.unit === "%" ? q.unit : " " + q.unit) : ""}`;

let cur: Def | null = null,
  p: P = {},
  e: P = {},
  st: any,
  t = 0,
  playing = !matchMedia("(prefers-reduced-motion: reduce)").matches,
  showPath = true;
const sim: Sim = {
  shots: [],
  ship: { x: 180, y: 400 },
  health: 1,
  fire(x, y, a, speed, missile) {
    if (this.shots.length < 400) this.shots.push({ x, y, vx: speed * Math.cos(a), vy: speed * Math.sin(a), missile });
  },
};
const restart = () => {
  if (!cur) return;
  st = cur.init();
  sim.shots = [];
};

const cv = $("view") as HTMLCanvasElement,
  cx = cv.getContext("2d")!,
  ink = new Ink(cx);
function size() {
  const r = cv.getBoundingClientRect(),
    d = Math.min(3, devicePixelRatio || 1);
  cv.width = Math.round(r.width * d);
  cv.height = Math.round((r.width * d * H) / W);
}
function frame() {
  const k = cv.width / W;
  cx.setTransform(k, 0, 0, k, 0, 0);
  cx.fillStyle = "#07060f";
  cx.fillRect(0, 0, W, H);
  cx.strokeStyle = "#ffffff10";
  cx.lineWidth = 1;
  for (let i = 60; i < W; i += 60) {
    cx.beginPath();
    cx.moveTo(i, 0);
    cx.lineTo(i, H);
    cx.stroke();
  }
  for (let j = 60; j < H; j += 60) {
    cx.beginPath();
    cx.moveTo(0, j);
    cx.lineTo(W, j);
    cx.stroke();
  }
  if (!cur) return;
  if (showPath) {
    cx.strokeStyle = "#ffe06655";
    cx.setLineDash([3, 5]);
    const L = cur.loop(e);
    const paths = cur.allPaths ? cur.pos(cur.init(), e, 0).length : 1;
    for (let index = 0; index < paths; index++) {
      cx.beginPath();
      let pen = false;
      for (let a = 0; a <= L; a += L / 240) {
        const q = cur.pos(cur.init(), e, a)[index];
        if (!q) {
          pen = false;
          continue;
        }
        if (pen) cx.lineTo(q.x, q.y);
        else cx.moveTo(q.x, q.y);
        pen = true;
      }
      cx.stroke();
    }
    cx.setLineDash([]);
  }
  cur.draw(cx, ink, st, e, sim, t);
  drawGuides();
  for (const s of sim.shots) {
    if (s.missile) {
      const a = Math.atan2(s.vy, s.vx);
      ink.lineStyle(2.5, 0xff9b46, 0.5).lineBetween(s.x, s.y, s.x - s.vx * 0.3, s.y - s.vy * 0.3);
      cx.save();
      cx.translate(s.x, s.y);
      cx.rotate(a);
      cx.strokeStyle = "#ff648a";
      cx.lineWidth = 1.5;
      cx.beginPath();
      cx.moveTo(9, 0);
      cx.lineTo(3, 2.5);
      cx.lineTo(-7, 2.5);
      cx.lineTo(-10, 5);
      cx.lineTo(-7, 0);
      cx.lineTo(-10, -5);
      cx.lineTo(-7, -2.5);
      cx.lineTo(3, -2.5);
      cx.closePath();
      cx.stroke();
      cx.restore();
    } else
      ink.lineStyle(1.5, 0xff50ff, 1).strokePoints(
        [
          { x: s.x, y: s.y - 5 },
          { x: s.x + 5, y: s.y },
          { x: s.x, y: s.y + 5 },
          { x: s.x - 5, y: s.y },
        ],
        true,
      );
  }
  const f = sim.ship;
  ink.lineStyle(1.5, 0x62fff4, 1).strokePoints(
    [
      { x: f.x, y: f.y - 11 },
      { x: f.x + 10, y: f.y + 7 },
      { x: f.x, y: f.y + 3 },
      { x: f.x - 10, y: f.y + 7 },
    ],
    true,
  );
  ink.lineStyle(1, 0x62fff4, 0.35).strokeCircle(f.x, f.y, 16);
}
// The slider being changed or focused, whose measurement the play area shows.
let guideKey: string | null = null;
// iPad Safari does not focus a range input it drags, so a guide shown by dragging fades after this
// long without a change unless its slider has focus.
const guideLingerMs = 1500;
let guideTimer = 0;
const guideColor = "#9ad7ff";

/** Where every ship is now, for guides that hang off them. */
function guideAnchors(): { x: number; y: number }[] {
  if (st?.ships?.length) return st.ships;
  if (typeof st?.x === "number" && typeof st?.y === "number") return [{ x: st.x, y: st.y }];
  const ships = cur?.pos(st, e, st.age) ?? [];
  return ships.length ? ships : [{ x: W / 2, y: H / 4 }];
}

/** A guide's label on a dark backing, so it stays readable over ships and paths. */
function guideLabel(text: string, x: number, y: number, align: CanvasTextAlign) {
  const width = cx.measureText(text).width;
  const left = align === "center" ? x - width / 2 : align === "left" ? x : x - width;
  cx.save();
  cx.globalAlpha = 0.8;
  cx.fillStyle = "#07060f";
  cx.fillRect(left - 3, y - 11, width + 6, 15);
  cx.restore();
  cx.textAlign = align;
  cx.fillText(text, x, y);
}

function drawGuide(guide: Guide) {
  cx.save();
  cx.strokeStyle = guideColor;
  cx.fillStyle = guideColor;
  cx.lineWidth = 1;
  cx.font = "11px system-ui, sans-serif";
  if (guide.kind === "line") {
    cx.setLineDash([4, 4]);
    cx.globalAlpha = 0.6;
    cx.beginPath();
    cx.moveTo(guide.from.x, guide.from.y);
    cx.lineTo(guide.to.x, guide.to.y);
    cx.stroke();
  } else if (guide.kind === "measure") {
    const { from, to } = guide;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    cx.beginPath();
    cx.moveTo(from.x, from.y);
    cx.lineTo(to.x, to.y);
    for (const [end, direction] of [
      [to, angle],
      [from, angle + Math.PI],
    ] as const)
      for (const side of [-1, 1]) {
        cx.moveTo(end.x, end.y);
        cx.lineTo(end.x - 6 * Math.cos(direction + side * 0.5), end.y - 6 * Math.sin(direction + side * 0.5));
      }
    cx.stroke();
    const vertical = Math.abs(to.x - from.x) < 1;
    cx.textAlign = vertical ? "left" : "center";
    cx.fillText(
      guide.label,
      vertical ? from.x + 6 : (from.x + to.x) / 2,
      vertical ? (from.y + to.y) / 2 + 4 : from.y - 6,
    );
  } else if (guide.kind === "wedge") {
    cx.globalAlpha = 0.18;
    cx.beginPath();
    cx.moveTo(guide.at.x, guide.at.y);
    cx.arc(guide.at.x, guide.at.y, guide.radius, guide.from, guide.to);
    cx.closePath();
    cx.fill();
    cx.globalAlpha = 1;
    cx.stroke();
    const middle = (guide.from + guide.to) / 2;
    cx.textAlign = "center";
    cx.fillText(
      guide.label,
      guide.at.x + (guide.radius + 14) * Math.cos(middle),
      guide.at.y + (guide.radius + 14) * Math.sin(middle),
    );
  } else {
    cx.setLineDash([4, 4]);
    cx.beginPath();
    cx.arc(guide.at.x, guide.at.y, guide.radius, 0, Math.PI * 2);
    cx.stroke();
    guideLabel(guide.label, guide.at.x, guide.at.y - guide.radius - 6, "center");
  }
  cx.restore();
}

function drawGuides() {
  if (!cur || !guideKey) return;
  const param = cur.params.find((q) => q.key === guideKey);
  if (!param) return;
  const lanes = cur.id === "reaper" ? reaperLanesFor(e) : null;
  const centres = lanes
    ? lanes.map((lane) => ({ x: reaperLanes[lane].center, share: reaperLanes[lane].swingShare }))
    : [{ x: W / 2, share: 1 }];
  const anchors = guideAnchors();
  // The middle ship (a squadron's leader) with this value at 0, which is where a weave swings from.
  const still = cur.pos(st, { ...e, [param.key]: 0 }, st.age);
  const zeroed = still[Math.floor(still.length / 2)] ?? anchors[0];
  const context = { enemy: cur.id, anchor: anchors[0], anchors, zeroed, ship: sim.ship, centres };
  for (const guide of measurementGuides(param.key, param.unit ?? "", e, context)) drawGuide(guide);
}
let last = 0;
function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (cur && playing) {
    t += dt;
    cur.step(st, dt, e, sim);
    for (const s of sim.shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    sim.shots = sim.shots.filter((s) => s.x > -20 && s.x < 380 && s.y > -20 && s.y < 500);
    if (st.age >= cur.loop(e)) {
      const keep = sim.shots;
      const loops = (st.loops ?? 0) + 1;
      restart();
      sim.shots = keep;
      // Enemies whose waves alternate, such as the stalkers, read how many loops have played.
      st.loops = loops;
    }
  }
  frame();
  requestAnimationFrame(tick);
}
const drag = (e: PointerEvent) => {
  const r = cv.getBoundingClientRect();
  sim.ship.x = clamp(((e.clientX - r.left) / r.width) * W, 10, 350);
  sim.ship.y = clamp(((e.clientY - r.top) / r.height) * H, 10, 470);
};
cv.addEventListener("pointerdown", (e) => {
  cv.setPointerCapture(e.pointerId);
  drag(e);
});
cv.addEventListener("pointermove", (e) => {
  if (e.buttons || e.pointerType === "touch") drag(e);
});
cv.addEventListener("keydown", (e) => {
  const d = ({ ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] } as any)[e.key];
  if (d) {
    e.preventDefault();
    sim.ship.x = clamp(sim.ship.x + d[0], 10, 350);
    sim.ship.y = clamp(sim.ship.y + d[1], 10, 470);
  }
});

// ---------- gallery ----------
function gallery() {
  $("list").innerHTML = defs
    .map(
      (d) =>
        `<button class="card" data-id="${d.id}"><canvas width="240" height="150" aria-hidden="true"></canvas><b>${d.name}</b><span>${d.blurb}</span><em>${changed(d).length ? changed(d).length + " changed" : "As in the game"}</em></button>`,
    )
    .join("");
  defs.forEach((d, i) => {
    const c = ($("list").children[i].querySelector("canvas") as HTMLCanvasElement).getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#07060f";
    c.fillRect(0, 0, 240, 150);
    const pp = effective(d, values(d)),
      s = d.init(),
      fake: Sim = { shots: [], ship: { x: 180, y: 400 }, health: 1, fire() {} };
    const at = d.id === "boss" ? 2.5 : d.id === "scout" ? 2.6 : d.id === "carrier" ? 2.6 : 2.2;
    for (let a = 0; a < at; a += 1 / 30) d.step(s, 1 / 30, pp, fake);
    const q =
      d.id === "reaper"
        ? { x: s.ships[0].x, y: s.ships[0].y }
        : d.id === "boss"
          ? { x: s.x, y: s.y }
          : (d.pos(s, pp, s.age)[Math.floor(d.pos(s, pp, s.age).length / 2)] ?? { x: 180, y: 120 });
    const span =
        d.id === "boss"
          ? 330
          : d.id === "patrol"
            ? 190
            : ["scout", "striker", "stalker", "guns"].includes(d.id)
              ? 230
              : 130,
      k = 240 / span;
    c.setTransform(
      k,
      0,
      0,
      k,
      120 - (d.id === "scout" || d.id === "striker" || d.id === "stalker" ? 180 : q.x) * k,
      75 - q.y * k,
    );
    d.draw(c, new Ink(c), s, pp, fake, 1);
  });
  const n = defs.reduce((a, d) => a + changed(d).length, 0);
  $("total").textContent = n
    ? `${n} changed ${n === 1 ? "value" : "values"} across ${defs.filter((d) => changed(d).length).length} enemies.`
    : "No changes yet. Every enemy flies as in the game.";
}
function openDef(d: Def) {
  cur = d;
  p = values(d);
  e = effective(d, p);
  sim.health = 1;
  ($("health") as HTMLInputElement).value = "100";
  $("healthOut").textContent = "100%";
  $("healthRow").hidden = !d.rage;
  restart();
  $("name").textContent = d.name;
  $("blurb").textContent = d.blurb;
  $("controls").innerHTML = (["Body", "Flight", "Attack", "Fear"] as const)
    .map((g) => {
      const ps = d.params.filter((q) => q.group === g);
      return ps.length
        ? `<fieldset><legend>${g}</legend>${ps
            .map((q) =>
              q.choices
                ? `<div class="row"><label for="p-${q.key}">${q.label}</label><select id="p-${q.key}" data-k="${q.key}">${q.choices.map((c, i) => `<option value="${i}"${p[q.key] === i ? " selected" : ""}>${c}</option>`).join("")}</select><span class="game">game: ${show(q, q.def)}</span></div>`
                : `<div class="row"><label for="p-${q.key}">${q.label}</label><output id="o-${q.key}">${show(q, p[q.key])}</output><input type="range" id="p-${q.key}" data-k="${q.key}" min="${q.min}" max="${q.max}" step="${q.step}" value="${p[q.key]}"><span class="game">game: ${show(q, q.def)}</span></div>`,
            )
            .join("")}</fieldset>`
        : "";
    })
    .join("");
  mark();
  $("gallery").hidden = true;
  $("editor").hidden = false;
  size();
  location.hash = d.id;
  $("back").focus({ preventScroll: true });
  scrollTo(0, 0);
}
function mark() {
  if (!cur) return;
  for (const q of cur.params)
    document
      .getElementById("p-" + q.key)!
      .closest(".row")!
      .classList.toggle("diff", p[q.key] !== q.def);
  const n = changed(cur).length;
  $("state").textContent = n ? `${n} changed from the game` : "As in the game";
  ($("resetOne") as HTMLButtonElement).disabled = !n;
}
$("controls").addEventListener("focusin", (event) => {
  guideKey = (event.target as HTMLElement).dataset.k ?? null;
});
$("controls").addEventListener("focusout", () => {
  guideKey = null;
});
$("controls").addEventListener("input", (event) => {
  const el = event.target as HTMLInputElement,
    k = el.dataset.k;
  if (!k || !cur) return;
  guideKey = k;
  clearTimeout(guideTimer);
  guideTimer = window.setTimeout(() => {
    if ((document.activeElement as HTMLElement | null)?.dataset.k !== k) guideKey = null;
  }, guideLingerMs);
  const q = cur.params.find((x) => x.key === k)!;
  p[k] = +el.value;
  const o = document.getElementById("o-" + k);
  if (o) o.textContent = show(q, p[k]);
  (saved[cur.id] ??= {})[k] = p[k];
  store();
  mark();
  e = effective(cur, p);
  if (q.group !== "Attack" || k === "firstShot" || k === "stagger") {
    const keep = sim.shots;
    const age = st.age;
    restart();
    sim.shots = keep;
    if (!cur.ground && !["patrol", "reaper", "boss", "guns"].includes(cur.id))
      st.age = Math.min(age, cur.loop(e) - 0.01);
  }
});
$("list").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("[data-id]") as HTMLElement | null;
  if (b) openDef(defs.find((d) => d.id === b.dataset.id)!);
});
const back = () => {
  cur = null;
  $("editor").hidden = true;
  $("gallery").hidden = false;
  gallery();
  history.replaceState(null, "", location.pathname + location.search);
};
$("back").onclick = back;
$("play").onclick = () => {
  playing = !playing;
  $("play").textContent = playing ? "Pause" : "Play";
};
$("restart").onclick = restart;
$("path").onclick = () => {
  showPath = !showPath;
  $("path").setAttribute("aria-pressed", String(showPath));
};
$("health").oninput = () => {
  sim.health = +($("health") as HTMLInputElement).value / 100;
  $("healthOut").textContent = Math.round(sim.health * 100) + "%";
};
$("resetOne").onclick = () => {
  if (!cur) return;
  delete saved[cur.id];
  store();
  openDef(cur);
  $("status").textContent = `${cur.name} is back to the game's values.`;
};
$("resetAll").onclick = () => {
  saved = {};
  store();
  gallery();
  $("status2").textContent = "Every enemy is back to the game's values.";
};
/** What the preview really flew, which the base speed only implies: it holds while the path's other sliders move. */
const flownPace = (d: Def) => {
  const key = mode(d) === "speed" ? "speed" : "pace";
  if (mode(d) === "none") return [];
  const now = effective(d, values(d))[key].toFixed(2);
  const game = effective(d, Object.fromEntries(d.params.map((q) => [q.key, q.def])))[key].toFixed(2);
  return now === game ? [] : [`- As flown in the preview, the game's own ${key}: ${now} (game ${game})`];
};
const summary = () => {
  const lines = [`Surrender enemy behavior, build ${BUILD}`];
  const ds = defs.filter((d) => changed(d).length);
  if (!ds.length) return lines.concat("Changed: none").join("\n");
  for (const d of ds)
    lines.push(
      d.name + ":",
      ...changed(d).map((q) => `- ${q.label}: ${show(q, values(d)[q.key])} (game ${show(q, q.def)})`),
      ...flownPace(d),
    );
  return lines.join("\n");
};
async function copy(statusId: string, outId: string) {
  const text = summary(),
    o = $(outId) as HTMLTextAreaElement;
  o.value = text;
  try {
    await navigator.clipboard.writeText(text);
    o.hidden = true;
    $(statusId).textContent = "Copied. Paste it in chat.";
  } catch {
    o.hidden = false;
    o.focus();
    o.select();
    $(statusId).textContent = "Copying was blocked. Select the text below and copy it.";
  }
}
$("copy").onclick = () => copy("status", "out");
$("copy2").onclick = () => copy("status2", "out2");
$("play").textContent = playing ? "Pause" : "Play";
$("build").textContent = BUILD;
addEventListener("resize", () => {
  if (cur) size();
});
// ---------- values from the game's Tune panel ----------
const tuneStrings = {
  empty: "Paste the text from the game's Tune panel first.",
  none: "No enemy values found in that text.",
  loaded: (values: number, enemies: number) =>
    `Loaded ${values} ${values === 1 ? "value" : "values"} for ${enemies} ${enemies === 1 ? "enemy" : "enemies"}; every other enemy value is back to the game's.`,
  otherTools: (count: number) =>
    `${count} ${count === 1 ? "line is" : "lines are"} for the fighter, weapons or join passes.`,
  unmatched: (lines: string[]) => `Not recognised, perhaps renamed since that build: ${lines.join("; ")}.`,
  undone: "Your values from before the load are back.",
};
// The tool's own values from before the last load, so a load never loses unsent changes.
let beforeLoad: Record<string, P> | null = null;
/** The tool's id for each enemy the game's Tune panel names differently. */
const toolIds: Record<string, string> = { bastion: "guns" };

$("tuneLoad").onclick = () => {
  const text = ($("tuneText") as HTMLTextAreaElement).value;
  if (!text.trim()) {
    $("tuneStatus").textContent = tuneStrings.empty;
    return;
  }
  const result = parseTuneSummary(text);
  const unmatched = [...result.unmatched];
  const loaded: Record<string, P> = {};
  for (const { enemy, key, value } of result.values) {
    const def = defs.find((d) => d.id === (toolIds[enemy] ?? enemy));
    if (def?.params.some((q) => q.key === key)) (loaded[def.id] ??= {})[key] = value;
    else unmatched.push(`${enemy} ${key}`);
  }
  const count = Object.values(loaded).reduce((total, values) => total + Object.keys(values).length, 0);
  if (count) {
    beforeLoad = structuredClone(saved);
    saved = loaded;
    store();
    gallery();
    $("tuneUndo").hidden = false;
  }
  $("tuneStatus").textContent = [
    count ? tuneStrings.loaded(count, Object.keys(loaded).length) : tuneStrings.none,
    result.otherTools ? tuneStrings.otherTools(result.otherTools) : "",
    unmatched.length ? tuneStrings.unmatched(unmatched) : "",
  ]
    .filter(Boolean)
    .join(" ");
};
$("tuneUndo").onclick = () => {
  if (!beforeLoad) return;
  saved = beforeLoad;
  beforeLoad = null;
  store();
  gallery();
  $("tuneUndo").hidden = true;
  $("tuneStatus").textContent = tuneStrings.undone;
};

gallery();
const start = defs.find((d) => d.id === location.hash.slice(1));
if (start) openDef(start);
requestAnimationFrame(tick);
