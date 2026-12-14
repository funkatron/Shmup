// Enemy behavior editor for Surrender. Art and default sizes come from the game's own modules;
// the flight and attack rules are restated here with every constant exposed as a parameter.
import { hullDesign, hullBox, textureFrame, paintHull, type HullKind } from "../../src/hull-art";
import { drawAirframe, drawBastionBase, drawBastionTurret } from "../../src/enemy-art";
import { enemyWidths, defaultSpeeds } from "../../src/encounters";
import { superWardenMaxHp, bastionGunHp } from "../../src/rules";

declare const BUILD: string;
const W = 360,
  H = 480,
  KEY = "surrender.enemyBehavior.v1";
const $ = (id: string) => document.getElementById(id)!;
const hex = (c: number) => "#" + c.toString(16).padStart(6, "0");
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const rad = (d: number) => (d * Math.PI) / 180;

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
  group: "Body" | "Flight" | "Attack";
  min: number;
  max: number;
  step: number;
  def: number;
  unit?: string;
  choices?: string[];
};
type P = Record<string, number>;
type Def = {
  id: string;
  name: string;
  blurb: string;
  loop: (p: P) => number;
  rage?: boolean;
  params: Param[];
  init(): any;
  step(s: any, dt: number, p: P, sim: Sim): void;
  pos(s: any, p: P, age: number): { x: number; y: number }[];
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
const fan = (
  sim: Sim,
  x: number,
  y: number,
  aim: number,
  count: number,
  spreadDeg: number,
  speed: number,
  missile = false,
) => {
  for (let i = 0; i < count; i++)
    sim.fire(x, y, aim + (count > 1 ? (i / (count - 1) - 0.5) * rad(spreadDeg) : 0), speed, missile);
};
const aimAt = (sim: Sim, x: number, y: number) => Math.atan2(sim.ship.y - y, sim.ship.x - x);
const bar = (ink: Ink, x: number, y: number, w: number, f: number) => {
  ink.fillStyle(0x452e34).fillRect(x - w / 2, y, w, 4);
  ink.fillStyle(0xdba17b).fillRect(x - w / 2, y, w * f, 4);
};

const scoutXY = (p: P, age: number) => {
  const right = p.side === 1,
    progress = -16 + (right ? p.rateRight : p.rateLeft) * p.speed * age;
  const arc = p.bend * Math.sin((p.arcs * Math.PI * progress) / 360);
  return { x: right ? 360 - progress : progress, y: p.depth + (right ? 300 - 24 * arc : 211 + 42 * arc), progress };
};
const raiderXY = (p: P, a: number) => {
  const age = a * p.speed,
    phase = age * p.pace,
    x = 180 + p.sweep * Math.sin(phase * 0.75);
  const retreat = clamp((age - (p.duration - 1.2)) / 1.2, 0, 1);
  const y = p.top + p.dive * (0.5 - 0.5 * Math.cos(phase * 0.9)) - 140 * (1 - Math.min(1, age / 0.65));
  return { x, y: y + (-55 - y) * retreat * retreat };
};
const frigateXY = (p: P, a: number) => {
  const t = clamp(a * p.speed, 0, p.duration),
    entry = Math.min(1, t / p.transition),
    exit = Math.max(0, (t - (p.duration - p.transition)) / p.transition);
  return { x: 180 + p.sweep * Math.sin((t * p.pace) / 120), y: p.height - 150 * (1 - entry + exit * exit) };
};
const strikerXY = (p: P, a: number, lane: number) => {
  const age = a * p.speed,
    progress = age * p.pace,
    entry = Math.min(1, progress / 1.1),
    q = Math.max(0, progress - 1.1);
  const exit = clamp((age - (p.duration - 0.7)) / 0.7, 0, 1);
  const x = 180 + lane * p.lane + p.weave * Math.sin(q * p.weaveRate + lane * 0.8);
  return {
    x: x + (390 - x) * exit,
    y: p.height - Math.abs(lane) * p.vee - 190 * (1 - entry) + q * p.descent,
    entry,
    exit,
  };
};
const stalkerXY = (p: P, a: number, i: number) => {
  const age = a * p.speed,
    z = Math.min(1, age / p.approach) ** 2,
    side = i % 2 ? 1 : -1,
    q = Math.max(0, age - p.approach);
  const exit = Math.max(0, (age - (p.duration - 0.65)) / 0.65);
  return {
    x: 180 + side * (15 + p.spread * z) + p.weave * Math.sin(q * 2) + side * exit * 200,
    y: 70 + i * p.stack + 55 * z + 12 * Math.sin(q * 3),
    z,
    exit,
    side,
    age,
  };
};

const defs: Def[] = [
  {
    id: "scout",
    name: "Scout flight",
    blurb: "Small fighters that cross the screen in a line. The leader fires one fan.",
    loop: (p) => 400 / (Math.min(p.rateLeft, p.rateRight) * p.speed) + p.count * p.spacing + 1,
    params: [
      R("width", "Size (drawn width)", "Body", enemyWidths.scout, 12, 96, 2, "px"),
      R("count", "Ships in the flight", "Body", 5, 1, 8, 1),
      { ...R("side", "Enters from", "Flight", 0, 0, 1, 1), choices: ["Left", "Right"] },
      R("speed", "Flight speed multiplier", "Flight", defaultSpeeds.scout, 0.5, 2.5, 0.05, "×"),
      R("spacing", "Gap between ships", "Flight", 0.3, 0.1, 1, 0.02, "s"),
      R("rateLeft", "Base speed from the left", "Flight", 102, 40, 260, 2, "px/s"),
      R("rateRight", "Base speed from the right", "Flight", 148, 40, 260, 2, "px/s"),
      R("bend", "Curve of the path (district sets 1 to 1.9)", "Flight", 1.4, -2.5, 2.5, 0.1),
      R("arcs", "Waves in the path", "Flight", 1, 1, 3, 1),
      R("depth", "Height on screen (district sets 0 to -66)", "Flight", -24, -80, 60, 2, "px"),
      R("fanDelay", "Leader fires after", "Attack", 1.2, 0.2, 4, 0.1, "s"),
      R("fanShots", "Shots in the fan", "Attack", 3, 0, 9, 1),
      R("fanSpread", "Fan spread", "Attack", 39, 0, 120, 1, "°"),
      R("shotSpeed", "Shot speed", "Attack", 120, 60, 400, 10, "px/s"),
      R("safe", "Holds fire when the fighter is closer than", "Attack", 90, 0, 200, 5, "px"),
    ],
    init: () => ({ age: 0, fired: false }),
    pos: (s, p, age) =>
      Array.from({ length: p.count }, (_, i) => scoutXY(p, age - i * p.spacing)).filter(
        (q) => q.progress >= -16 && q.progress <= 376,
      ),
    step(s, dt, p, sim) {
      s.age += dt;
      const l = scoutXY(p, s.age);
      if (!s.fired && s.age >= p.fanDelay && l.progress <= 376) {
        s.fired = true;
        if (Math.hypot(l.x - sim.ship.x, l.y - sim.ship.y) >= p.safe)
          fan(sim, l.x, l.y, aimAt(sim, l.x, l.y), p.fanShots, p.fanSpread, p.shotSpeed);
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
      ...body("raider", 6),
      R("duration", "Time on screen", "Flight", 7, 3, 15, 0.5, "s"),
      R("sweep", "Side-to-side reach", "Flight", 90, 0, 160, 5, "px"),
      R("pace", "Weave pace", "Flight", 1.5, 0.5, 4, 0.1),
      R("top", "Highest point", "Flight", 65, 20, 200, 5, "px"),
      R("dive", "Dive depth", "Flight", 210, 0, 320, 10, "px"),
      R("firstShot", "First shot after", "Attack", 0.8, 0.2, 4, 0.1, "s"),
      R("interval", "Time between shots", "Attack", 1.33, 0.2, 4, 0.01, "s"),
      R("shots", "Shots each time", "Attack", 1, 1, 7, 1),
      R("spread", "Spread", "Attack", 0, 0, 90, 1, "°"),
      R("shotSpeed", "Shot speed", "Attack", 350, 60, 500, 10, "px/s"),
    ],
    init: () => ({ age: 0, cd: -1 }),
    pos: (s, p, age) => [raiderXY(p, age)],
    step(s, dt, p, sim) {
      if (s.cd < 0) s.cd = p.firstShot;
      s.age += dt;
      s.cd -= dt;
      const q = raiderXY(p, s.age);
      if (s.age >= 0.65 && s.cd <= 0) {
        s.cd += p.interval;
        fan(sim, q.x, q.y, aimAt(sim, q.x, q.y), p.shots, p.spread, p.shotSpeed);
      }
    },
    draw(c, ink, s, p) {
      const q = raiderXY(p, s.age);
      hull(c, "raider", p.width, q.x, q.y);
    },
  },
  {
    id: "carrier",
    name: "Carrier",
    blurb: "Crosses the screen once without firing. It drops a weapon chip when destroyed.",
    loop: (p) => 460 / (p.rate * p.speed),
    params: [
      R("width", "Size (drawn width)", "Body", enemyWidths.carrier, 12, 96, 2, "px"),
      R("hp", "Hit points", "Body", 1, 1, 20, 1),
      R("speed", "Flight speed multiplier", "Flight", defaultSpeeds.carrier, 0.5, 2.5, 0.05, "×"),
      R("rate", "Base speed", "Flight", 76, 20, 240, 2, "px/s"),
      R("height", "Height on screen", "Flight", 180, 40, 400, 5, "px"),
      { ...R("side", "Enters from", "Flight", 1, 0, 1, 1), choices: ["Left", "Right"] },
    ],
    init: () => ({ age: 0 }),
    pos: (s, p, age) => {
      const x = 360 + p.width / 2 + 2 - p.rate * p.speed * age;
      return [{ x: p.side === 1 ? x : 360 - x, y: p.height }];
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
      ...body("frigate", 10, 60),
      R("duration", "Time on screen", "Flight", 12, 4, 20, 0.5, "s"),
      R("transition", "Entry and exit time", "Flight", 1.2, 0.4, 3, 0.1, "s"),
      R("sweep", "Side-to-side reach", "Flight", 120, 0, 160, 5, "px"),
      R("pace", "Patrol pace", "Flight", 70, 20, 200, 5),
      R("height", "Patrol height", "Flight", 95, 40, 240, 5, "px"),
      R("firstSalvo", "First salvo after", "Attack", 1.2, 0.2, 5, 0.1, "s"),
      R("interval", "Time between salvos", "Attack", 2, 0.5, 6, 0.1, "s"),
      R("ignition", "Warning flare before launch", "Attack", 0.4, 0, 1.5, 0.05, "s"),
      R("missiles", "Missiles in a salvo", "Attack", 4, 1, 8, 1),
      R("spread", "Salvo spread", "Attack", 60, 0, 150, 5, "°"),
      R("missileSpeed", "Missile speed", "Attack", 240, 60, 400, 10, "px/s"),
    ],
    init: () => ({ age: 0, cd: -1, ign: 0, aim: 0 }),
    pos: (s, p, age) => [frigateXY(p, age)],
    step(s, dt, p, sim) {
      if (s.cd < 0) s.cd = p.firstSalvo;
      s.age += dt;
      s.cd -= dt;
      const q = frigateXY(p, s.age);
      if (s.ign > 0) {
        s.ign -= dt;
        if (s.ign <= 0)
          for (let i = 0; i < p.missiles; i++)
            sim.fire(
              q.x + (i - (p.missiles - 1) / 2) * 10,
              q.y + 13,
              s.aim + (p.missiles > 1 ? (i / (p.missiles - 1) - 0.5) * rad(p.spread) : 0),
              p.missileSpeed,
              true,
            );
      }
      if (s.cd <= 0 && s.age >= 1.2) {
        s.cd += p.interval;
        s.ign = Math.max(0.001, p.ignition);
        s.aim = aimAt(sim, q.x, q.y);
      }
    },
    draw(c, ink, s, p) {
      const q = frigateXY(p, s.age);
      hull(c, "frigate", p.width, q.x, q.y);
      if (s.ign > 0)
        for (let i = 0; i < p.missiles; i++)
          ink.fillStyle(0xffa43a, 0.9).fillCircle(q.x + (i - (p.missiles - 1) / 2) * 10, q.y + 13, 3);
    },
  },
  {
    id: "striker",
    name: "Striker squadron",
    blurb: "A fast vee of interceptors that weaves, fires single shots and exits to one side.",
    loop: (p) => p.duration / p.speed,
    params: [
      ...body("striker", 2),
      R("count", "Ships in the squadron", "Body", 7, 1, 9, 2),
      R("duration", "Time on screen", "Flight", 6, 3, 14, 0.5, "s"),
      R("pace", "Pace", "Flight", 1.7, 0.5, 4, 0.1),
      R("lane", "Gap between ships", "Flight", 40, 10, 60, 2, "px"),
      R("vee", "Depth of the vee", "Flight", 22, 0, 50, 2, "px"),
      R("height", "Height of the leader", "Flight", 95, 30, 240, 5, "px"),
      R("weave", "Weave width", "Flight", 45, 0, 120, 5, "px"),
      R("weaveRate", "Weave rate", "Flight", 2.5, 0, 6, 0.1),
      R("descent", "Drift down the screen", "Flight", 30, 0, 120, 5, "px/s"),
      R("firstShot", "First shot after", "Attack", 1.2, 0.2, 5, 0.1, "s"),
      R("stagger", "Delay between ships", "Attack", 0.16, 0, 1, 0.02, "s"),
      R("interval", "Time between shots", "Attack", 4, 0.3, 8, 0.1, "s"),
      R("shotSpeed", "Shot speed", "Attack", 240, 60, 500, 10, "px/s"),
    ],
    init: () => ({ age: 0, cd: null as number[] | null }),
    pos: (s, p, age) => Array.from({ length: p.count }, (_, i) => strikerXY(p, age, i - (p.count - 1) / 2)),
    step(s, dt, p, sim) {
      s.cd ??= Array.from({ length: 9 }, (_, i) => p.firstShot + i * p.stagger);
      s.age += dt;
      this.pos(s, p, s.age).forEach((q: any, i: number) => {
        s.cd[i] -= dt;
        if (s.cd[i] <= 0 && q.entry >= 1 && q.exit === 0 && q.x > 0 && q.x < 360 && q.y > 0 && q.y < 380) {
          s.cd[i] = p.interval;
          sim.fire(q.x, q.y + 12, aimAt(sim, q.x, q.y), p.shotSpeed);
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
    loop: (p) => (p.duration + p.count * 0.5) / p.speed,
    params: [
      ...body("stalker", 8),
      R("count", "Stalkers in a wave", "Body", 3, 1, 5, 1),
      R("duration", "Time on screen", "Flight", 8, 4, 16, 0.5, "s"),
      R("approach", "Time rising from the street", "Flight", 1.5, 0.3, 4, 0.1, "s"),
      R("spread", "Distance from the centre", "Flight", 85, 20, 150, 5, "px"),
      R("weave", "Weave width", "Flight", 25, 0, 80, 5, "px"),
      R("stack", "Vertical gap between stalkers", "Flight", 25, 0, 80, 5, "px"),
      R("firstShot", "First fan after rising", "Attack", 0.4, 0, 3, 0.1, "s"),
      R("stagger", "Delay between stalkers", "Attack", 0.35, 0, 1.5, 0.05, "s"),
      R("interval", "Time between fans", "Attack", 2, 0.3, 6, 0.1, "s"),
      R("shots", "Shots in a fan", "Attack", 3, 1, 9, 1),
      R("fanSpread", "Fan spread", "Attack", 20, 0, 120, 1, "°"),
      R("shotSpeed", "Shot speed", "Attack", 220, 60, 500, 10, "px/s"),
    ],
    init: () => ({ age: 0, cd: null as number[] | null }),
    pos: (s, p, age) =>
      Array.from({ length: p.count }, (_, i) => stalkerXY(p, age - i * 0.5, i)).filter(
        (q) => q.age >= 0 && q.age < p.duration,
      ),
    step(s, dt, p, sim) {
      s.cd ??= Array.from({ length: 5 }, (_, i) => p.firstShot + i * p.stagger);
      s.age += dt;
      for (let i = 0; i < p.count; i++) {
        const q = stalkerXY(p, s.age - i * 0.5, i);
        if (q.age < p.approach || q.age >= p.duration) continue;
        s.cd[i] -= dt;
        if (s.cd[i] <= 0 && q.exit === 0 && q.x > 0 && q.x < 360) {
          s.cd[i] = p.interval;
          fan(sim, q.x, q.y + 12, aimAt(sim, q.x, q.y), p.shots, p.fanSpread, p.shotSpeed);
        }
      }
    },
    draw(c, ink, s, p, sim, t) {
      for (const q of this.pos(s, p, s.age) as any[]) {
        const k = 0.16 + 0.84 * q.z;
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
          clamp((k - 0.16) / 0.84, 0, 1),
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
      R("hp", "Hit points per gun", "Body", bastionGunHp, 1, 20, 1),
      R("guns", "Guns on a roof", "Body", 2, 1, 2, 1),
      R("scroll", "Base speed (the roof scrolls down the screen)", "Flight", 104, 0, 208, 4, "px/s"),
      R("turn", "Turn rate", "Attack", 60, 10, 360, 5, "°/s"),
      R("firstShot", "First shot after", "Attack", 0.8, 0, 3, 0.1, "s"),
      R("stagger", "Delay between the guns", "Attack", 0.35, 0, 1.5, 0.05, "s"),
      R("interval", "Time between fans", "Attack", 1.5, 0.3, 6, 0.1, "s"),
      R("charge", "Charge time (aim line shown)", "Attack", 0.5, 0, 2, 0.05, "s"),
      R("shots", "Shots in a fan", "Attack", 3, 1, 9, 1),
      R("fanSpread", "Fan spread", "Attack", 25, 0, 120, 1, "°"),
      R("shotSpeed", "Shot speed", "Attack", 200, 60, 500, 10, "px/s"),
    ],
    init: () => ({ age: 0, g: null as any }),
    pos: (s, p, age) => [{ x: 180, y: -20 + p.scroll * age }],
    step(s, dt, p, sim) {
      s.g ??= [0, 1].map((i) => ({ angle: Math.PI / 2, cd: p.firstShot + i * p.stagger, charge: -1 }));
      s.age += dt;
      const y = -20 + p.scroll * s.age;
      s.g.slice(0, p.guns).forEach((g: any, i: number) => {
        const gx = 180 + (p.guns === 1 ? 0 : i === 0 ? -23.56 : 23.56);
        if (!(y > 15 && y < sim.ship.y - 25)) return;
        const aim = Math.atan2(sim.ship.y - y, sim.ship.x - gx);
        if (g.charge < 0) {
          const d = Math.atan2(Math.sin(aim - g.angle), Math.cos(aim - g.angle));
          g.angle += clamp(d, -rad(p.turn) * dt, rad(p.turn) * dt);
          g.cd -= dt;
          if (g.cd <= 0) g.charge = Math.max(0.001, p.charge);
        }
        if (g.charge >= 0) {
          g.charge -= dt;
          if (g.charge <= 0) {
            fan(
              sim,
              gx + 22 * Math.cos(g.angle),
              y + 22 * Math.sin(g.angle),
              g.angle,
              p.shots,
              p.fanSpread,
              p.shotSpeed,
            );
            g.charge = -1;
            g.cd = p.interval;
          }
        }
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
      (s.g ?? []).slice(0, p.guns).forEach((g: any, i: number) => {
        const gx = 180 + (p.guns === 1 ? 0 : i === 0 ? -23.56 : 23.56);
        if (g.charge >= 0)
          ink
            .lineStyle(1, 0xff9850, 0.45)
            .lineBetween(gx, y, gx + 500 * Math.cos(g.angle), y + 500 * Math.sin(g.angle));
        drawBastionTurret(ink as any, gx, y, g.angle, 1, g.charge, 0);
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
      R("width", "Size (drawn width)", "Body", 120, 60, 200, 4, "px"),
      R("hp", "Hit points", "Body", 50, 10, 200, 5),
      R("sweep", "Side-to-side reach", "Flight", 108, 0, 160, 4, "px"),
      R("bob", "Up-and-down reach", "Flight", 55, 0, 120, 5, "px"),
      R("height", "Patrol height", "Flight", 140, 60, 260, 5, "px"),
      R("pace", "Patrol pace", "Flight", 70, 20, 200, 5),
      R("rage", "Extra speed when nearly destroyed", "Flight", 70, 0, 200, 5, "%"),
      R("firstShot", "First fan after", "Attack", 1.5, 0.3, 5, 0.1, "s"),
      R("interval", "Time between fans", "Attack", 1.33, 0.3, 5, 0.01, "s"),
      R("shots", "Shots in a fan", "Attack", 5, 1, 13, 1),
      R("fanSpread", "Fan spread", "Attack", 70, 0, 180, 5, "°"),
      R("shotSpeed", "Shot speed", "Attack", 220, 60, 500, 10, "px/s"),
    ],
    init: () => ({ age: 0, phase: 0, cd: -1 }),
    pos(s, p, age) {
      const ph = age * p.pace;
      return [
        {
          x: 180 + p.sweep * Math.sin(ph / 120),
          y: p.height + p.bob * Math.sin(ph / 60) - 180 * (1 - Math.min(1, age / 1.5)),
        },
      ];
    },
    step(s, dt, p, sim) {
      if (s.cd < 0) s.cd = p.firstShot;
      const boost = 1 + ((1 - sim.health) * p.rage) / 100;
      s.age += dt;
      s.phase += dt * p.pace * boost;
      s.cd -= dt * boost;
      const q = this.cur(s, p);
      if (s.age >= 1.5 && s.cd <= 0) {
        s.cd = p.interval;
        const y = q.y + p.width * 0.2;
        fan(sim, q.x, y, aimAt(sim, q.x, y), p.shots, p.fanSpread, p.shotSpeed);
      }
    },
    cur: (s: any, p: P) => ({
      x: 180 + p.sweep * Math.sin(s.phase / 120),
      y: p.height + p.bob * Math.sin(s.phase / 60) - 180 * (1 - Math.min(1, s.age / 1.5)),
    }),
    draw(c, ink, s, p, sim) {
      const q = (this as any).cur(s, p);
      hull(c, "warden", p.width, q.x, q.y, false, Math.min(3, Math.floor(4 * (1 - sim.health))));
      bar(ink, q.x, q.y - p.width * 0.36, 120, sim.health);
    },
  } as Def & { cur: any },
  {
    id: "reaper",
    name: "Reaper",
    blurb: "Hunts you with five-shot fans, then closes in and sweeps a blade on every third attack.",
    loop: () => 20,
    rage: true,
    params: [
      R("width", "Size (drawn width)", "Body", 80, 40, 140, 4, "px"),
      R("hp", "Hit points", "Body", 50, 10, 200, 5),
      R("sweep", "Side-to-side reach", "Flight", 100, 0, 160, 5, "px"),
      R("top", "Highest point", "Flight", 120, 40, 240, 5, "px"),
      R("dive", "Dive depth", "Flight", 125, 0, 240, 5, "px"),
      R("pace", "Drift pace", "Flight", 0.9, 0.2, 3, 0.1),
      R("rage", "Extra speed when nearly destroyed", "Flight", 50, 0, 200, 5, "%"),
      R("firstShot", "First attack after", "Attack", 1.5, 0.3, 5, 0.1, "s"),
      R("interval", "Time between fans", "Attack", 1, 0.3, 5, 0.1, "s"),
      R("shots", "Shots in a fan", "Attack", 5, 1, 13, 1),
      R("fanSpread", "Fan spread", "Attack", 45, 0, 180, 5, "°"),
      R("shotSpeed", "Shot speed", "Attack", 220, 60, 500, 10, "px/s"),
      R("bladeEvery", "Blade on every nth attack (0 for never)", "Attack", 3, 0, 6, 1),
      R("bladeAim", "Blade warning time", "Attack", 0.75, 0.1, 2.5, 0.05, "s"),
      R("bladeSweep", "Blade sweep time", "Attack", 0.5, 0.1, 2, 0.05, "s"),
      R("bladeArc", "Blade sweep arc", "Attack", 75, 10, 180, 5, "°"),
      R("bladeLength", "Blade length", "Attack", 130, 40, 260, 5, "px"),
      R("bladeFold", "Rest after the blade", "Attack", 1.25, 0.2, 4, 0.05, "s"),
    ],
    init: () => ({ age: 0, phase: 0, cd: -1, attack: 0, aa: 0, volley: 0, aim: 0, x: 180, y: -100 }),
    pos(s, p, age) {
      const ph = age * p.pace;
      return [
        {
          x: 180 + p.sweep * Math.sin(ph * 1.1),
          y: p.top + p.dive * (0.5 - 0.5 * Math.cos(ph * 0.9)) - 190 * (1 - Math.min(1, age / 1.5)),
        },
      ];
    },
    step(s, dt, p, sim) {
      if (s.cd < 0) s.cd = p.firstShot;
      const boost = 1 + ((1 - sim.health) * p.rage) / 100;
      s.age += dt;
      s.phase += dt * p.pace * boost;
      const entry = 190 * (1 - Math.min(1, s.age / 1.5));
      let tx = 180 + p.sweep * Math.sin(s.phase * 1.1),
        ty = p.top + p.dive * (0.5 - 0.5 * Math.cos(s.phase * 0.9));
      if (s.attack === 1 || s.attack === 2) {
        tx = clamp(sim.ship.x, 40, 320);
        ty = clamp(sim.ship.y - p.bladeLength * 0.78, 40, 340);
      }
      s.x += (tx - s.x) * Math.min(1, dt * (s.attack === 1 ? 3 : 5));
      s.y += (ty - entry - s.y) * Math.min(1, dt * 4);
      if (s.attack === 0) {
        s.cd -= dt * boost;
        if (s.cd <= 0 && s.age >= 1.5) {
          const aim = aimAt(sim, s.x, s.y);
          if (p.bladeEvery > 0 && s.volley++ % p.bladeEvery === p.bladeEvery - 1) {
            s.attack = 1;
            s.aa = 0;
            s.aim = aim;
          } else {
            fan(sim, s.x, s.y + 24, aim, p.shots, p.fanSpread, p.shotSpeed);
            s.cd = p.interval;
          }
        }
      } else {
        s.aa += dt;
        if (s.attack === 1) {
          s.aim = aimAt(sim, s.x, s.y);
          if (s.aa >= p.bladeAim) {
            s.attack = 2;
            s.aa = 0;
          }
        } else if (s.attack === 2) {
          if (s.aa >= p.bladeSweep) {
            s.attack = 3;
            s.aa = 0;
          }
        } else if (s.aa >= p.bladeFold) {
          s.attack = 0;
          s.cd = 0.5;
        }
      }
    },
    draw(c, ink, s, p, sim, t) {
      const arc = rad(p.bladeArc);
      if (s.attack === 1) {
        const pts = [
          { x: s.x, y: s.y },
          ...Array.from({ length: 17 }, (_, i) => ({
            x: s.x + p.bladeLength * Math.cos(s.aim - arc / 2 + (arc * i) / 16),
            y: s.y + p.bladeLength * Math.sin(s.aim - arc / 2 + (arc * i) / 16),
          })),
        ];
        ink.fillStyle(0xff7437, 0.15).fillPoints(pts, true);
        ink.lineStyle(1, 0xffa36c, 0.8).strokePoints(pts, true);
      }
      const sweepA = s.aim + (Math.min(1, s.aa / p.bladeSweep) - 0.5) * arc;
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
              { x: s.x + dx * p.bladeLength + (nx * w) / 2, y: s.y + dy * p.bladeLength + (ny * w) / 2 },
              { x: s.x + dx * p.bladeLength - (nx * w) / 2, y: s.y + dy * p.bladeLength - (ny * w) / 2 },
              { x: s.x - nx * w * 0.2, y: s.y - ny * w * 0.2 },
            ],
            true,
          );
        }
      const deploy =
        s.attack === 1
          ? Math.min(1, s.aa / p.bladeAim)
          : s.attack === 2
            ? 1
            : s.attack === 3
              ? Math.max(0, 1 - s.aa / p.bladeFold)
              : 0;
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
        1,
        s.attack === 2 ? sweepA : s.attack === 1 ? s.aim : undefined,
      );
      bar(ink, s.x, s.y - p.width * 0.6, 80, sim.health);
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
      R("width", "Size (drawn width)", "Body", 300, 160, 340, 10, "px"),
      R("hp", "Hit points", "Body", superWardenMaxHp, 100, 2000, 50),
      R("sway", "Side-to-side sway", "Flight", 22, 0, 80, 2, "px"),
      R("pace", "Sway pace", "Flight", 40, 10, 160, 5),
      R("height", "Height on screen", "Flight", 110, 60, 200, 5, "px"),
      R("stage2", "Curtains begin below health", "Attack", 67, 5, 100, 1, "%"),
      R("stage3", "Beam begins below health", "Attack", 33, 0, 95, 1, "%"),
      R("firstShot", "First attack after", "Attack", 2.8, 1, 8, 0.1, "s"),
      R("warn", "Warning lines before each attack", "Attack", 1, 0.2, 3, 0.1, "s"),
      R("interval", "Time between attacks at full health", "Attack", 1.33, 1, 5, 0.01, "s"),
      R("shots", "Shots in a fan or curtain", "Attack", 10, 2, 20, 1),
      R("fanSpread", "Fan spread", "Attack", 130, 20, 180, 5, "°"),
      R("curtainWidth", "Curtain width", "Attack", 270, 60, 340, 10, "px"),
      R("shotSpeed", "Shot speed", "Attack", 250, 60, 500, 10, "px/s"),
      R("beamAim", "Beam warning time", "Attack", 2, 0.3, 5, 0.1, "s"),
      R("beamSweep", "Beam sweep time", "Attack", 3, 0.5, 8, 0.1, "s"),
      R("beamArc", "Beam sweep arc", "Attack", 30, 0, 120, 5, "°"),
      R("beamWidth", "Beam width", "Attack", 70, 20, 160, 5, "px"),
      R("beamRest", "Rest after the beam", "Attack", 3, 0, 8, 0.5, "s"),
    ],
    init: () => ({ age: 0, phase: 0, next: -1, warned: false, attack: "fan", salvo: 0, beam: -1, aim: 0 }),
    pos(s, p, age) {
      return [{ x: 180 + p.sway * Math.sin((age * p.pace) / 100), y: p.height - 200 * (1 - Math.min(1, age / 1.8)) }];
    },
    step(s, dt, p, sim) {
      if (s.next < 0) s.next = p.firstShot;
      const f = sim.health,
        boost = 2 - f,
        stage = f * 100 > p.stage2 ? 0 : f * 100 > p.stage3 ? 1 : 2;
      s.age += dt;
      s.phase += dt * p.pace * boost;
      s.x = 180 + p.sway * Math.sin(s.phase / 100);
      s.y = p.height - 200 * (1 - Math.min(1, s.age / 1.8));
      s.my = s.y + p.width * 0.2;
      if (s.beam >= 0) {
        const a = s.age - s.beam;
        if (a < p.beamAim) s.aim = aimAt(sim, s.x, s.my - 20);
        else if (a >= p.beamAim + p.beamSweep + p.beamRest) {
          s.beam = -1;
          s.next = s.age + 1;
        }
        return;
      }
      if (s.age < s.next - p.warn) return;
      if (!s.warned) {
        s.attack =
          stage === 0
            ? "fan"
            : stage === 1
              ? s.salvo % 2
                ? "barrage"
                : "fan"
              : ["fan", "barrage", "beam"][s.salvo % 3];
        s.aim = aimAt(sim, s.x, s.my);
        s.warned = true;
        if (s.attack === "beam") {
          s.beam = s.age;
          s.warned = false;
          s.salvo++;
          return;
        }
      }
      if (s.age >= s.next) {
        for (let i = 0; i < p.shots; i++) {
          const k = i / (p.shots - 1) - 0.5;
          if (s.attack === "barrage") sim.fire(s.x + k * p.curtainWidth, s.my, Math.PI / 2, p.shotSpeed);
          else sim.fire(s.x, s.my, s.aim + k * rad(p.fanSpread), p.shotSpeed);
        }
        s.salvo++;
        s.next = s.age + Math.max(1, p.interval / boost);
        s.warned = false;
      }
    },
    draw(c, ink, s, p, sim) {
      if (s.x === undefined) return;
      hull(c, "warden", p.width, s.x, s.y, false, Math.min(3, Math.floor(4 * (1 - sim.health))));
      ink.fillStyle(0x452b33).fillRect(12, 10, 336, 6);
      ink.fillStyle(sim.health * 100 <= p.stage3 ? 0xff6948 : 0xd98b73).fillRect(12, 10, 336 * sim.health, 6);
      if (s.beam >= 0) {
        const a = s.age - s.beam,
          o = { x: s.x, y: s.my - 20 };
        const band = (ang: number, w: number, col: number, al: number) => {
          const dx = Math.cos(ang),
            dy = Math.sin(ang),
            nx = -dy,
            ny = dx;
          ink.fillStyle(col, al).fillPoints(
            [
              { x: o.x + nx * w * 0.2, y: o.y + ny * w * 0.2 },
              { x: o.x + dx * 140 + (nx * w) / 2, y: o.y + dy * 140 + (ny * w) / 2 },
              { x: o.x + dx * 650 + (nx * w) / 2, y: o.y + dy * 650 + (ny * w) / 2 },
              { x: o.x + dx * 650 - (nx * w) / 2, y: o.y + dy * 650 - (ny * w) / 2 },
              { x: o.x + dx * 140 - (nx * w) / 2, y: o.y + dy * 140 - (ny * w) / 2 },
              { x: o.x - nx * w * 0.2, y: o.y - ny * w * 0.2 },
            ],
            true,
          );
        };
        if (a < p.beamAim) {
          band(s.aim, p.beamWidth, 0xff5145, 0.18);
          ink.lineStyle(3, 0xffcf85).strokeCircle(o.x, o.y, 10 + a * 12);
        } else if (a < p.beamAim + p.beamSweep) {
          const q = (a - p.beamAim) / p.beamSweep,
            ang = s.aim + (q - 0.5) * rad(p.beamArc),
            w = p.beamWidth * Math.max(0.08, Math.min(1, q * 25, (1 - q) * 25));
          for (const [k, col, al] of [
            [1.3, 0xff2030, 0.15],
            [1, 0xff3040, 0.7],
            [0.78, 0xff5b51, 1],
            [0.52, 0xffb46e, 1],
            [0.26, 0xfff4d6, 1],
          ] as const)
            band(ang, w * k, col, al);
        }
        return;
      }
      if (s.warned)
        for (let i = 0; i < p.shots; i++) {
          const k = i / (p.shots - 1) - 0.5,
            a = s.attack === "barrage" ? Math.PI / 2 : s.aim + k * rad(p.fanSpread),
            sx = s.attack === "barrage" ? s.x + k * p.curtainWidth : s.x;
          ink.lineStyle(1, 0xff528c, 0.55).lineBetween(sx, s.my, sx + Math.cos(a) * 550, s.my + Math.sin(a) * 550);
        }
    },
  },
];

// ---------- base speed ----------
// Base speed is the enemy's average travel speed along its path, in playfield pixels per second,
// before the tuning multiplier. Scouts, the carrier and roof guns already have a literal one.
const mode = (d: Def) =>
  ["scout", "carrier", "guns"].includes(d.id) ? "none" : d.params.some((q) => q.key === "speed") ? "speed" : "pace";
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
    cx.beginPath();
    const L = cur.loop(e);
    let pen = false;
    for (let a = 0; a <= L; a += L / 240) {
      const q = cur.pos(cur.init(), e, a)[0];
      if (!q) {
        pen = false;
        continue;
      }
      if (pen) cx.lineTo(q.x, q.y);
      else cx.moveTo(q.x, q.y);
      pen = true;
    }
    cx.stroke();
    cx.setLineDash([]);
  }
  cur.draw(cx, ink, st, e, sim, t);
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
      restart();
      sim.shots = keep;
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
      d.id === "reaper" || d.id === "boss"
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
  $("controls").innerHTML = (["Body", "Flight", "Attack"] as const)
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
$("controls").addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement,
    k = el.dataset.k;
  if (!k || !cur) return;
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
    if (!["patrol", "reaper", "boss", "guns"].includes(cur.id)) st.age = Math.min(age, cur.loop(e) - 0.01);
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
const summary = () => {
  const lines = [`Surrender enemy behavior, build ${BUILD}`];
  const ds = defs.filter((d) => changed(d).length);
  if (!ds.length) return lines.concat("Changed: none").join("\n");
  for (const d of ds)
    lines.push(
      d.name + ":",
      ...changed(d).map((q) => `- ${q.label}: ${show(q, values(d)[q.key])} (game ${show(q, q.def)})`),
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
gallery();
const start = defs.find((d) => d.id === location.hash.slice(1));
if (start) openDef(start);
requestAnimationFrame(tick);
