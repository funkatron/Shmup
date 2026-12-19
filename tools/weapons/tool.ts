// Weapon editor for Surrender. The missile, cannon and drone laser rules are the game's own
// (src/missile-flight.ts, src/cannon-fire.ts, src/drone-fire.ts), run here with an edited copy of their numbers.
// The Defensive drone preview runs the game's drone wing and beams (./guard-preview.ts).
import type Phaser from "phaser";
import { cannonPods, cannonVolley } from "../../src/cannon-fire";
import { droneRules, droneVolley } from "../../src/drone-fire";
import { drawGuardMarks } from "../../src/drones/guard-marks";
import { droneBox, droneTraces, fighterBox, fighterTraces } from "../../src/fighter-shape";
import {
  missileBearing,
  missileExhaustPower,
  missileSpeed,
  missileStraighten,
  missileTurn,
  missileVolley,
} from "../../src/missile-flight";
import {
  radarForLevel,
  radarHalfAngle,
  radarNose,
  radarRange,
  radarPulse,
  radarPulseSpan,
  radarReaches,
} from "../../src/missile-radar";
import { drawEnemyPlume } from "../../src/missile-plume";
import { playfieldHeight } from "../../src/resolution";
import { segmentBoxEntry } from "../../src/rules";
import {
  cannonRulesFrom,
  droneRulesFrom,
  missileRulesFrom,
  weaponParams,
  weaponValueText,
  type WeaponId,
  type WeaponParam,
  type WeaponValues,
} from "../../src/weapon-tuning";
import { BeamInk, GuardPreview, incomingIds, Stand, type Incoming, type Round } from "./guard-preview";

declare const BUILD: string;
const W = 360,
  H = 480,
  KEY = "surrender.weapons.v1",
  STEP = 1 / 60;
const $ = (id: string) => document.getElementById(id)!;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Values = WeaponValues;
type Param = WeaponParam;

type Weapon = { id: WeaponId; name: string; intro: string; hint: string; params: Param[] };
const weapons: Weapon[] = [
  {
    id: "missiles",
    name: "Missiles",
    intro:
      "Missiles on the Y button. A volley leaves in a fan. With a lock, every missile turns toward a target the radar has locked; without one, they fan out, then straighten and fly ahead.",
    hint: "Drag the fighter. Missiles home only on a target the radar pulse has reached, as in the game. With the radar on and Fire by itself on, the preview fires only while locked. Turn the radar off and the preview holds Y, so you see the unlocked mode whatever that switch says.",
    params: weaponParams.missiles,
  },
  {
    id: "cannon",
    name: "Cannon",
    intro:
      "The cannon fires while you hold B. Level 2 adds the right wing pod, level 3 the left, and level 4 twin nose barrels. Each barrel fires every shot, fanned slightly.",
    hint: "Drag the fighter. The cannon fires all the time here, as if B were held.",
    params: weaponParams.cannon,
  },
  {
    id: "drones",
    name: "Drone lasers",
    intro:
      "Each drone fires a laser beam with the cannon. Every drone fires at once, and a beam damages each enemy it passes through once.",
    hint: "Drag the fighter. In Fixed row the drones fly in a row and fire straight ahead, as if B were held. Choose Defensive to watch them guard the fighter against incoming fire.",
    params: weaponParams.drones,
  },
];

// ---------- saved state ----------
type Saved = Partial<Record<WeaponId, Values>> & {
  level?: number;
  target?: string;
  weapon?: string;
  noLock?: boolean;
  formation?: string;
  incoming?: string;
};
let saved: Saved = {};
try {
  saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
} catch {
  saved = {};
}
const store = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* editing still works without storage */
  }
};
const read = (weapon: Weapon): Values =>
  Object.fromEntries(
    weapon.params.map((q) => {
      const kept = saved[weapon.id]?.[q.key];
      return [q.key, typeof kept === "number" ? clamp(kept, q.min, q.max) : q.def];
    }),
  );
const values = Object.fromEntries(weapons.map((w) => [w.id, read(w)])) as Record<WeaponId, Values>;
let rules = missileRulesFrom(values.missiles),
  cannon = cannonRulesFrom(values.cannon),
  drones = droneRulesFrom(values.drones);
const refreshRules = () => {
  rules = missileRulesFrom(values.missiles);
  cannon = cannonRulesFrom(values.cannon);
  drones = droneRulesFrom(values.drones);
  // The Defensive preview's wing and beams read the game's own rule object, as tune mode does.
  Object.assign(droneRules, drones);
};
refreshRules();
let weapon = weapons.find((w) => w.id === saved.weapon) ?? weapons[0];
const changed = (w: Weapon) => w.params.filter((q) => values[w.id][q.key] !== q.def);
const show = weaponValueText;

// ---------- targets ----------
type TargetKind = { id: string; name: string; hp: number; halfWidth: number; halfHeight: number; moves: boolean };
// Targets rest inside the radar cone of a fighter at its starting place.
const restY = 290;
const wardenLift = 30;
const targetKinds: TargetKind[] = [
  { id: "hover", name: "Hovering, 10 HP", hp: 10, halfWidth: 30, halfHeight: 16, moves: false },
  { id: "sweep", name: "Sweeping, 6 HP", hp: 6, halfWidth: 24, halfHeight: 14, moves: true },
  { id: "warden", name: "Warden-sized, 100 HP", hp: 100, halfWidth: 60, halfHeight: 34, moves: false },
  { id: "none", name: "No target", hp: 0, halfWidth: 0, halfHeight: 0, moves: false },
];
let kind = targetKinds.find((k) => k.id === saved.target) ?? targetKinds[0];
const defaultLevel = 2;
// A stale or hand-edited save can hold anything; only a finite number is a level.
let level = Number.isFinite(saved.level) ? clamp(Math.round(saved.level as number), 1, 4) : defaultLevel;
// The drone page flies a fixed row, or the game's Defensive formation against incoming fire.
type Formation = "row" | "Defensive";
const formationIds: readonly Formation[] = ["row", "Defensive"];
let formation: Formation = saved.formation === "Defensive" ? "Defensive" : "row";
let incoming: Incoming = incomingIds.find((id) => id === saved.incoming) ?? "both";
const guarding = () => weapon.id === "drones" && formation === "Defensive";

// ---------- simulation ----------
type Missile = {
  x: number;
  y: number;
  rotation: number;
  age: number;
  rail: { x: number; y: number };
  heading: number;
  homing: boolean;
  launched: boolean;
  points: { x: number; y: number; time: number }[];
};
type Bolt = { x: number; y: number; angle: number };
type Beam = { x: number; y: number; distance: number; hit: boolean };
const respawnSeconds = 1;
// The preview can hold the radar off, to show the unlocked mode against a target.
let noLock = saved.noLock === true;
// Drones in the preview fly a fixed row behind the fighter: offsets from its centre, in fly order.
const droneSlots = [
  [-20, 36],
  [20, 36],
  [-40, 46],
  [40, 46],
];
const sim = {
  ship: { x: 180, y: 420 },
  missiles: [] as Missile[],
  bolts: [] as Bolt[],
  beams: [] as Beam[],
  cooldown: 0.4,
  cannonCooldown: 0,
  droneCooldown: 0,
  time: 0,
  target: { x: 180, y: restY, hp: 0, alive: false, since: 0, away: 0, flash: 0, hits: 0 },
  locked: false,
  lastKill: null as { seconds: number; hits: number } | null,
  // The wing a lone missile leaves from; it alternates each volley.
  side: -1 as 1 | -1,
};
const guard = new GuardPreview(sim.ship);
// The target as the Defensive wing and beams see it.
const targetStand = new Stand(sim.target.x, sim.target.y);
const dronePlaces = () =>
  droneSlots.slice(0, level).map(([dx, dy]) => ({ x: clamp(sim.ship.x + dx, 4, W - 4), y: sim.ship.y + dy }));
function spawnTarget() {
  const t = sim.target;
  t.hp = kind.hp;
  t.alive = kind.id !== "none";
  t.since = sim.time;
  t.hits = 0;
  t.flash = 0;
  sim.locked = false;
}
function restart() {
  sim.missiles = [];
  sim.bolts = [];
  sim.beams = [];
  sim.cooldown = 0.4;
  sim.cannonCooldown = 0;
  sim.droneCooldown = 0;
  sim.time = 0;
  sim.lastKill = null;
  guard.reset();
  spawnTarget();
}
function moveTarget() {
  const t = sim.target;
  if (!kind.moves) {
    t.x = 180;
    t.y = kind.id === "warden" ? restY - wardenLift : restY;
    return;
  }
  const phase = sim.time - t.since;
  t.x = 180 + 130 * Math.sin(phase * 1.1);
  t.y = restY - 90 + 90 * Math.cos(phase * 2.2);
}
/** Deals damage to the target and reports the kill. */
function strike(damage: number) {
  const t = sim.target;
  t.hp -= damage;
  t.hits++;
  t.flash = 0.12;
  if (t.hp <= 0) {
    t.alive = false;
    t.away = 0;
    sim.lastKill = { seconds: sim.time - t.since, hits: t.hits };
  }
}
/** Whether a path from (x, y) by (dx, dy) passes through the live target. */
function crossesTarget(x: number, y: number, dx: number, dy: number) {
  const t = sim.target;
  return t.alive && segmentBoxEntry(t.x - x, t.y - y, dx, dy, kind.halfWidth, kind.halfHeight) !== undefined;
}
function stepMissiles(dt: number) {
  const t = sim.target;
  // The radar's pulse locks a target it passes over, and the lock holds until the target is gone.
  const radar = radarForLevel(level),
    spans = radarPulseSpan(sim.time - dt, sim.time, radar),
    reach = Math.max(kind.halfWidth, kind.halfHeight);
  if (
    !noLock &&
    t.alive &&
    spans.some(({ near, far }) => radarReaches(radarNose(sim.ship), t, reach, near, far, radar))
  )
    sim.locked = true;
  if (!t.alive) sim.locked = false;

  // With fire on lock, the preview leaves Y alone and volleys fire only while locked; otherwise Y is held.
  sim.cooldown = Math.max(0, sim.cooldown - dt);
  // With the radar off the preview holds the missile button, so the unlocked fan can be tuned.
  if (sim.cooldown <= 0 && (noLock || !rules.fireOnLock || sim.locked)) {
    sim.cooldown = rules.cooldownSeconds;
    sim.side = sim.side === 1 ? -1 : 1;
    for (const { rail, heading } of missileVolley(level, rules, sim.side))
      sim.missiles.push({
        x: sim.ship.x + rail.x,
        y: sim.ship.y + rail.y,
        rotation: 0,
        age: 0,
        rail,
        heading,
        homing: sim.locked,
        launched: false,
        points: [],
      });
  }
  sim.missiles = sim.missiles.filter((m) => {
    m.age += dt;
    if (m.age < rules.ignitionSeconds) {
      m.x = sim.ship.x + m.rail.x;
      m.y = sim.ship.y + m.rail.y;
      return true;
    }
    const flight = m.age - rules.ignitionSeconds;
    if (!m.launched) {
      m.launched = true;
      m.x = sim.ship.x + m.rail.x;
      m.y = sim.ship.y + m.rail.y;
      m.rotation = m.heading;
    }
    if (!t.alive) m.homing = false;
    // Two modes, as in the game: a locked missile homes; an unlocked one fans out, then straightens.
    if (m.homing) {
      if (flight >= rules.homingDelaySeconds) m.rotation = missileTurn(m.rotation, missileBearing(m, t), dt, rules);
    } else {
      m.rotation = missileStraighten(m.rotation, flight, dt, rules);
    }
    const travel = missileSpeed(flight, rules) * dt;
    m.x += Math.sin(m.rotation) * travel;
    m.y -= Math.cos(m.rotation) * travel;
    m.points.push({ x: m.x, y: m.y, time: m.age });
    while (m.points.length && m.points[0].time < m.age - rules.trailSeconds) m.points.shift();
    if (t.alive && Math.abs(m.x - t.x) <= kind.halfWidth && Math.abs(m.y - t.y) <= kind.halfHeight) {
      strike(rules.damage);
      return false;
    }
    return !(m.y < -5 || m.x < -12 || m.x > W + 12 || m.y > H + 12 || m.age > rules.lifetimeSeconds);
  });
}
function stepCannon(dt: number) {
  // As in the game, the cannon fires whenever its timer has run out while B is held.
  sim.cannonCooldown -= dt;
  if (sim.cannonCooldown <= 0.000001) {
    sim.cannonCooldown += 1 / cannon.shotsPerSecond;
    for (const bolt of cannonVolley(level, sim.ship, cannonPods(level, sim.ship, cannon), cannon)) sim.bolts.push(bolt);
  }
  sim.bolts = sim.bolts.filter((b) => {
    const travel = cannon.speed * dt,
      dx = Math.sin(b.angle) * travel,
      dy = -Math.cos(b.angle) * travel;
    const hit = crossesTarget(b.x, b.y, dx, dy);
    b.x += dx;
    b.y += dy;
    if (hit) {
      strike(cannon.damage);
      return false;
    }
    return !(b.y < -5 || b.x < -12 || b.x > W + 12);
  });
}
function stepDrones(dt: number) {
  sim.droneCooldown = droneVolley(
    sim.droneCooldown,
    dt,
    true,
    () => {
      for (const place of dronePlaces()) sim.beams.push({ ...place, distance: 0, hit: false });
      return level;
    },
    drones,
  );
  const length = drones.lengthShare * playfieldHeight,
    speed = drones.speedShare * playfieldHeight;
  sim.beams = sim.beams.filter((beam) => {
    const previous = beam.distance;
    beam.distance += speed * dt;
    const tailY = beam.y - Math.max(0, previous - length),
      headY = beam.y - beam.distance;
    // A beam damages the target once, however long it plays across it.
    if (!beam.hit && crossesTarget(beam.x, tailY, 0, headY - tailY)) {
      beam.hit = true;
      strike(drones.damage);
    }
    return beam.y - (beam.distance - length) > -20;
  });
}
function stepGuard(dt: number) {
  const t = sim.target;
  targetStand.setPosition(t.x, t.y);
  targetStand.visible = t.alive;
  guard.step(dt, "Defensive", level, incoming, {
    sprite: targetStand,
    halfWidth: kind.halfWidth,
    halfHeight: kind.halfHeight,
    strike: (damage) => t.alive && strike(damage),
  });
}
function step(dt: number) {
  sim.time += dt;
  const t = sim.target;
  if (t.alive) moveTarget();
  else if (kind.id !== "none" && (t.away += dt) >= respawnSeconds) spawnTarget();
  t.flash = Math.max(0, t.flash - dt);
  if (weapon.id === "missiles") stepMissiles(dt);
  else if (weapon.id === "cannon") stepCannon(dt);
  else if (guarding()) stepGuard(dt);
  else stepDrones(dt);
}

// ---------- drawing ----------
const cv = $("view") as HTMLCanvasElement,
  c = cv.getContext("2d")!;
let scale = 1;
function size() {
  const r = cv.getBoundingClientRect(),
    ratio = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(r.width * ratio);
  cv.height = Math.round(r.height * ratio);
  scale = cv.width / W;
}
const line = (points: number[], dx = 0, dy = 0) => {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2)
    if (i) c.lineTo(points[i] + dx, points[i + 1] + dy);
    else c.moveTo(points[i] + dx, points[i + 1] + dy);
  c.stroke();
};
const segment = (x1: number, y1: number, x2: number, y2: number, width: number, color: string, alpha: number) => {
  c.globalAlpha = alpha;
  c.lineWidth = width;
  c.strokeStyle = color;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  c.globalAlpha = 1;
};
// The missile outline, as traced in src/beam.ts (a 10 × 16 box). The fighter and drone come from src/fighter-shape.ts.
const missileTrace = [5, 2, 7, 11, 5, 9, 3, 11, 5, 2];
const plumeLayers: [number, string, number, number][] = [
  [7, "#ff521b", 0.3, 1],
  [4, "#ffa43a", 0.85, 0.8],
  [2, "#fff4bf", 1, 0.48],
];
function drawMissile(m: Missile) {
  for (let j = 1; j < m.points.length; j++) {
    const a = m.points[j - 1],
      b = m.points[j];
    segment(a.x, a.y, b.x, b.y, 3, "#ff9b46", 0.65 * (1 - (m.age - a.time) / rules.trailSeconds));
  }
  const power = missileExhaustPower(m.age, rules),
    dx = -Math.sin(m.rotation),
    dy = Math.cos(m.rotation),
    x = m.x + dx * 5,
    y = m.y + dy * 5,
    length = (rules.plumeLength + 3 * Math.sin(sim.time * 90)) * power;
  for (const [width, color, alpha, share] of plumeLayers)
    segment(x, y, x + dx * length * share, y + dy * length * share, width * Math.sqrt(power), color, alpha);
  c.save();
  c.translate(m.x, m.y);
  c.rotate(m.rotation);
  c.strokeStyle = "#ffffff";
  c.lineWidth = 1.2;
  line(missileTrace, -5, -8);
  c.restore();
}
function drawTarget() {
  const t = sim.target;
  if (!t.alive) return;
  const w = kind.halfWidth,
    h = kind.halfHeight;
  c.lineWidth = 1.5;
  c.strokeStyle = t.flash > 0 ? "#ffffff" : "#ff6f91";
  c.fillStyle = "rgba(255,111,145,.12)";
  c.beginPath();
  c.moveTo(t.x, t.y + h);
  c.lineTo(t.x + w, t.y - h * 0.3);
  c.lineTo(t.x + w * 0.5, t.y - h);
  c.lineTo(t.x - w * 0.5, t.y - h);
  c.lineTo(t.x - w, t.y - h * 0.3);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = "#2e2950";
  c.fillRect(t.x - w, t.y - h - 9, w * 2, 4);
  c.fillStyle = "#ff6f91";
  c.fillRect(t.x - w, t.y - h - 9, (w * 2 * Math.max(0, t.hp)) / kind.hp, 4);
}
const radarGreen = "#9affdf";
function drawRadar() {
  const radar = radarForLevel(level),
    nose = radarNose(sim.ship),
    range = radarRange(radar),
    half = radarHalfAngle(radar),
    pulse = radarPulse(sim.time, radar),
    up = -Math.PI / 2;
  c.beginPath();
  c.moveTo(nose.x, nose.y);
  c.arc(nose.x, nose.y, range, up - half, up + half);
  c.closePath();
  c.fillStyle = "rgba(154,255,223,.05)";
  c.fill();
  c.globalAlpha = 0.35;
  c.strokeStyle = radarGreen;
  c.lineWidth = 1;
  c.stroke();
  // As in the game: the arc, with a fading trail behind it, dims as it reaches the rim.
  const strength = 1 - 0.7 * pulse.travelled;
  const arc = (radius: number, width: number, alpha: number) => {
    if (radius <= 0) return;
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.beginPath();
    c.arc(nose.x, nose.y, radius, up - half, up + half);
    c.stroke();
  };
  for (let i = 1; i <= 4; i++) arc(pulse.radius - i * 6, 4, 0.18 * strength * (1 - i / 5));
  arc(pulse.radius, 2, strength);
  c.globalAlpha = 1;
  const t = sim.target;
  if (!sim.locked || !t.alive) return;
  c.setLineDash([3, 5]);
  segment(nose.x, nose.y, t.x, t.y, 1.5, "#ffae57", 0.8);
  c.setLineDash([]);
}
// The game's bolt and drone beam colours (src/main.ts): wide faint glow, then core, then white-hot centre.
const boltLayers: [number, string, number][] = [
  [8, "#5cff91", 0.13],
  [4, "#38d978", 1],
  [1.5, "#e5ffdf", 1],
];
const beamLayers: [number, string, number][] = [
  [12, "#197bff", 0.18],
  [7, "#197bff", 0.65],
  [4, "#5bdcff", 1],
  [1.5, "#efffff", 1],
];
function drawBolt(b: Bolt) {
  const tailX = b.x - Math.sin(b.angle) * cannon.boltLength,
    tailY = b.y + Math.cos(b.angle) * cannon.boltLength;
  for (const [width, color, alpha] of boltLayers) segment(b.x, b.y, tailX, tailY, width, color, alpha);
}
function drawBeam(beam: Beam) {
  const length = drones.lengthShare * playfieldHeight,
    headY = beam.y - beam.distance,
    tailY = beam.y - Math.max(0, beam.distance - length);
  for (const [width, color, alpha] of beamLayers) segment(beam.x, tailY, beam.x, headY, width, color, alpha);
}
// Small stand-ins for the wing pods and drones.
function drawPod(x: number, y: number) {
  c.strokeStyle = "#62fff4";
  c.lineWidth = 1.4;
  line([x, y - 6, x + 3, y + 4, x - 3, y + 4, x, y - 6]);
}
const droneColor = 0xc499ff;
const hex = (color: number) => `#${color.toString(16).padStart(6, "0")}`;
/** A colour as Phaser tints it: each channel multiplied by the tint's. */
const tinted = (color: number, tint: number) =>
  [16, 8, 0].reduce(
    (sum, shift) => sum + ((Math.round((((color >> shift) & 255) * ((tint >> shift) & 255)) / 255) & 255) << shift),
    0,
  );
/** Draws `traces`, drawn in a `w` × `h` box, centred on (`x`, `y`) and turned by `rotation`. */
function traced(traces: number[][], box: { w: number; h: number }, x: number, y: number, rotation: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  for (const trace of traces) line(trace, -box.w / 2, -box.h / 2);
  c.restore();
}
function drawDrone(x: number, y: number, rotation = 0, tint = 0xffffff) {
  c.strokeStyle = hex(tinted(droneColor, tint));
  c.lineWidth = 1.2;
  traced(droneTraces, droneBox, x, y, rotation);
}
// An enemy shot and an enemy missile, as traced in src/beam.ts.
const incomingBox = { w: 18, h: 18 },
  incomingTraces = [
    [9, 4, 14, 9, 9, 14, 4, 9, 9, 4],
    [9, 8, 9, 10],
  ];
const enemyMissileBox = { w: 12, h: 24 },
  enemyMissileTraces = [
    [6, 2, 8, 7, 8, 18, 4, 18, 4, 7, 6, 2],
    [4, 9, 8, 9],
    [4, 14, 1, 20, 4, 18],
    [8, 14, 11, 20, 8, 18],
  ];
// Lets the game's overlay and plume drawing paint on the preview canvas.
const canvasInk = {
  lineStyle(width: number, color: number, alpha: number) {
    c.lineWidth = width;
    c.strokeStyle = hex(color);
    c.globalAlpha = alpha;
  },
  lineBetween(x1: number, y1: number, x2: number, y2: number) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  },
  strokeCircle(x: number, y: number, radius: number) {
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.stroke();
  },
};
// The lock circle the game draws round each shot a Defensive drone has locked (src/main.ts).
const lockRing = { radius: 6, color: 0xdf9eff, alpha: 0.95 };
function drawRound(round: Round) {
  const { sprite } = round;
  if (round.missileAge === undefined) {
    c.globalAlpha = 1;
    c.strokeStyle = "#ff50ff";
    c.lineWidth = 1.2;
    traced(incomingTraces, incomingBox, sprite.x, sprite.y, 0);
    return;
  }
  drawEnemyPlume(canvasInk, sprite, round.vx, round.vy, round.missileAge, sim.time * 1000);
  c.globalAlpha = 1;
  c.strokeStyle = "#ff648a";
  c.lineWidth = 1.2;
  traced(enemyMissileTraces, enemyMissileBox, sprite.x, sprite.y, sprite.rotation);
}
function drawGuard() {
  const { wing, beams, rounds } = guard;
  for (const beam of beams.beams)
    for (const { color, alpha, points } of (beam.ink as unknown as BeamInk).fills) {
      c.globalAlpha = alpha;
      c.fillStyle = hex(color);
      c.beginPath();
      for (const [i, p] of points.entries())
        if (i) c.lineTo(p.x, p.y);
        else c.moveTo(p.x, p.y);
      c.closePath();
      c.fill();
    }
  for (const round of rounds) drawRound(round);
  if (wing.drones.length) drawGuardMarks(canvasInk as unknown as Phaser.GameObjects.Graphics, sim.ship, wing.locks);
  canvasInk.lineStyle(1, lockRing.color, lockRing.alpha);
  for (const target of wing.locks.values())
    if (target.visible) canvasInk.strokeCircle(target.x, target.y, lockRing.radius);
  c.globalAlpha = 1;
  for (const drone of wing.drones) drawDrone(drone.x, drone.y, drone.rotation, (drone as unknown as Stand).tint);
}
function frame() {
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.fillStyle = "#07060f";
  c.fillRect(0, 0, W, H);
  c.lineJoin = c.lineCap = "round";
  drawTarget();
  if (weapon.id === "missiles") for (const m of sim.missiles) drawMissile(m);
  if (weapon.id === "cannon") {
    for (const b of sim.bolts) drawBolt(b);
    for (const pod of cannonPods(level, sim.ship, cannon)) drawPod(pod.x, pod.y);
  }
  if (guarding()) drawGuard();
  else if (weapon.id === "drones") {
    for (const beam of sim.beams) drawBeam(beam);
    for (const place of dronePlaces()) drawDrone(place.x, place.y);
  }
  c.strokeStyle = "#62fff4";
  c.lineWidth = 1.4;
  for (const trace of fighterTraces) line(trace, sim.ship.x - fighterBox.w / 2, sim.ship.y - fighterBox.h / 2);
  if (weapon.id === "missiles" && !noLock) drawRadar();
}

// ---------- text ----------
const text = {
  locked: "Locked: missiles home.",
  unlocked: "No lock: missiles fan out, then straighten.",
  noTarget: "No target: missiles fan out, then straighten.",
  radarOff: "Radar off",
  radarOn: "Radar on",
  noKill: "No kill yet",
  unchanged: "As in the game",
  changedCount: (n: number) => `${n} changed from the game`,
  reset: (name: string) => `Reset ${name.toLowerCase()}`,
  resetDone: (name: string) => `${name}: back to the game's values.`,
  cannonVolley: (bolts: number) => `${bolts} ${bolts === 1 ? "bolt" : "bolts"} a shot`,
  droneVolley: (count: number) => `${count} ${count === 1 ? "drone" : "drones"}`,
  missileVolley: (count: number) => `${count} a volley`,
  damageRate: (perSecond: number) => `up to ${+perSecond.toFixed(1)} damage/s`,
  guardHint:
    "Drag the fighter into the fire. In Defensive the drones circle the fighter, lock rounds inside the faint guard ring and fire on their own, faster and with smaller beams. A Defensive beam harms only enemy fire and stops at the first round it hits. A round that gets inside the ram radius sends a drone into it. A drone hit three times is lost and a new one launches. The Defensive sliders change all of this live.",
  formations: { row: "Fixed row", Defensive: "Defensive" } as Record<Formation, string>,
  incoming: {
    none: "Nothing",
    shots: "Enemy shots",
    missiles: "Enemy missiles",
    both: "Shots and missiles",
  } as Record<Incoming, string>,
  stopped: (n: number) => `Shot down: ${n}`,
  caught: (n: number) => `Taken by drones: ${n}`,
  fighterHits: (n: number) => `Hits on the fighter: ${n}`,
  dronesLost: (n: number) => `Drones lost: ${n}`,
  canvasLabel: (name: string) =>
    `Live preview of the fighter firing its ${name.toLowerCase()}. Drag, or use the arrow keys, to move the fighter.`,
};
function weaponStats() {
  if (weapon.id === "cannon") {
    const bolts = cannonVolley(level, sim.ship, cannonPods(level, sim.ship, cannon), cannon).length;
    return [text.cannonVolley(bolts), text.damageRate(bolts * cannon.shotsPerSecond * cannon.damage)];
  }
  if (guarding()) {
    const { stopped, caught, hits, lost } = guard.tally;
    return [
      text.droneVolley(level),
      text.stopped(stopped),
      text.caught(caught),
      text.fighterHits(hits),
      text.dronesLost(lost),
    ];
  }
  if (weapon.id === "drones")
    return [text.droneVolley(level), text.damageRate((level * drones.damage) / drones.volleySeconds)];
  const count = missileVolley(level, rules).length;
  const lock = kind.id === "none" ? text.noTarget : sim.locked ? text.locked : text.unlocked;
  return [text.missileVolley(count), text.damageRate((count * rules.damage) / rules.cooldownSeconds), lock];
}
function stats() {
  const kill = sim.lastKill
    ? `Last kill: ${sim.lastKill.seconds.toFixed(1)} s, ${sim.lastKill.hits} hits`
    : kind.id === "none"
      ? ""
      : text.noKill;
  $("stats").textContent = [...weaponStats(), kill].filter(Boolean).join(" · ");
}
function mark() {
  for (const q of weapon.params)
    $("p-" + q.key)
      .closest(".row")!
      .classList.toggle("diff", values[weapon.id][q.key] !== q.def);
  const n = changed(weapon).length;
  $("state").textContent = n ? text.changedCount(n) : text.unchanged;
  ($("reset") as HTMLButtonElement).disabled = !n;
}
function controls() {
  const v = values[weapon.id];
  const groups = [...new Set(weapon.params.map((q) => q.group))];
  $("controls").innerHTML = groups
    .map(
      (group) =>
        `<fieldset><legend>${group}</legend>${weapon.params
          .filter((q) => q.group === group)
          .map(
            (q) =>
              `<div class="row"><label for="p-${q.key}">${q.label}</label><output id="o-${q.key}">${show(q, v[q.key])}</output><input type="range" id="p-${q.key}" data-k="${q.key}" min="${q.min}" max="${q.max}" step="${q.step}" value="${v[q.key]}"><span class="game">game: ${show(q, q.def)}</span></div>`,
          )
          .join("")}</fieldset>`,
    )
    .join("");
  mark();
}
function showWeapon() {
  $("weapons").innerHTML = weapons
    .map((w) => `<button data-weapon="${w.id}" aria-pressed="${w === weapon}">${w.name}</button>`)
    .join("");
  $("heading").textContent = weapon.name;
  $("intro").textContent = weapon.intro;
  $("hint").textContent = guarding() ? text.guardHint : weapon.hint;
  $("guardbar").hidden = weapon.id !== "drones";
  $("incomingrow").hidden = formation !== "Defensive";
  $("reset").textContent = text.reset(weapon.name);
  $("nolock").hidden = weapon.id !== "missiles";
  $("nolock").textContent = noLock ? text.radarOff : text.radarOn;
  $("nolock").setAttribute("aria-pressed", String(!noLock));
  $("view").setAttribute("aria-label", text.canvasLabel(weapon.name));
  controls();
}
$("weapons").onclick = (event) => {
  const button = (event.target as HTMLElement).closest("[data-weapon]") as HTMLElement | null;
  const next = weapons.find((w) => w.id === button?.dataset.weapon);
  if (!next || next === weapon) return;
  weapon = next;
  saved.weapon = weapon.id;
  store();
  $("status").textContent = "";
  showWeapon();
  restart();
};
$("nolock").onclick = () => {
  noLock = !noLock;
  saved.noLock = noLock;
  store();
  showWeapon();
  restart();
};
$("controls").addEventListener("input", (event) => {
  const el = event.target as HTMLInputElement,
    key = el.dataset.k;
  const q = weapon.params.find((x) => x.key === key);
  if (!key || !q) return;
  values[weapon.id][key] = +el.value;
  refreshRules();
  $("o-" + key).textContent = show(q, values[weapon.id][key]);
  saved[weapon.id] = Object.fromEntries(changed(weapon).map((x) => [x.key, values[weapon.id][x.key]]));
  store();
  mark();
  $("status").textContent = "";
});
$("reset").onclick = () => {
  delete saved[weapon.id];
  store();
  values[weapon.id] = read(weapon);
  refreshRules();
  controls();
  restart();
  $("status").textContent = text.resetDone(weapon.name);
};
const summary = () => {
  const lines = [`Surrender weapons, build ${BUILD}`];
  const edited = weapons.filter((w) => changed(w).length);
  if (!edited.length) return lines.concat("Changed: none").join("\n");
  for (const w of edited)
    lines.push(
      `${w.name}:`,
      ...changed(w).map((q) => `- ${q.label}: ${show(q, values[w.id][q.key])} (game ${show(q, q.def)})`),
    );
  return lines.join("\n");
};
$("copy").onclick = async () => {
  const o = $("out") as HTMLTextAreaElement;
  o.value = summary();
  try {
    await navigator.clipboard.writeText(o.value);
    o.hidden = true;
    $("status").textContent = "Copied. Paste it in chat.";
  } catch {
    o.hidden = false;
    o.focus();
    o.select();
    $("status").textContent = "Copying was blocked. Select the text below and copy it.";
  }
};

// ---------- preview controls ----------
const targetSelect = $("target") as HTMLSelectElement;
targetSelect.innerHTML = targetKinds.map((k) => `<option value="${k.id}">${k.name}</option>`).join("");
targetSelect.value = kind.id;
targetSelect.onchange = () => {
  kind = targetKinds.find((k) => k.id === targetSelect.value)!;
  saved.target = kind.id;
  store();
  restart();
};
const formationSelect = $("formation") as HTMLSelectElement,
  incomingSelect = $("incoming") as HTMLSelectElement;
formationSelect.innerHTML = formationIds.map((id) => `<option value="${id}">${text.formations[id]}</option>`).join("");
formationSelect.value = formation;
incomingSelect.innerHTML = incomingIds.map((id) => `<option value="${id}">${text.incoming[id]}</option>`).join("");
incomingSelect.value = incoming;
formationSelect.onchange = () => {
  formation = formationIds.find((id) => id === formationSelect.value) ?? "row";
  saved.formation = formation;
  store();
  showWeapon();
  restart();
};
incomingSelect.onchange = () => {
  incoming = incomingIds.find((id) => id === incomingSelect.value) ?? "both";
  saved.incoming = incoming;
  store();
  restart();
};
function levels() {
  $("levels").innerHTML = [1, 2, 3, 4]
    .map((n) => `<button data-level="${n}" aria-pressed="${n === level}">Level ${n}</button>`)
    .join("");
}
$("levels").onclick = (event) => {
  const button = (event.target as HTMLElement).closest("[data-level]") as HTMLElement | null;
  if (!button) return;
  level = +button.dataset.level!;
  saved.level = level;
  store();
  levels();
};
let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
$("play").onclick = () => {
  playing = !playing;
  $("play").textContent = playing ? "Pause" : "Play";
};
$("restart").onclick = restart;
const drag = (event: PointerEvent) => {
  const r = cv.getBoundingClientRect();
  sim.ship.x = clamp(((event.clientX - r.left) / r.width) * W, 10, 350);
  sim.ship.y = clamp(((event.clientY - r.top) / r.height) * H, 10, 470);
};
cv.addEventListener("pointerdown", (event) => {
  cv.setPointerCapture(event.pointerId);
  drag(event);
});
cv.addEventListener("pointermove", (event) => {
  if (event.buttons || event.pointerType === "touch") drag(event);
});
const nudges: Record<string, [number, number]> = {
  ArrowLeft: [-12, 0],
  ArrowRight: [12, 0],
  ArrowUp: [0, -12],
  ArrowDown: [0, 12],
};
cv.addEventListener("keydown", (event) => {
  const nudge = nudges[event.key];
  if (!nudge) return;
  event.preventDefault();
  sim.ship.x = clamp(sim.ship.x + nudge[0], 10, 350);
  sim.ship.y = clamp(sim.ship.y + nudge[1], 10, 470);
});

// ---------- loop ----------
let last = 0,
  owed = 0;
function tick(now: number) {
  // A background tab can return after seconds away; do not replay them.
  owed = Math.min(owed + (playing ? Math.min(0.1, (now - last) / 1000) : 0), 0.1);
  last = now;
  for (; owed >= STEP; owed -= STEP) step(STEP);
  frame();
  stats();
  requestAnimationFrame(tick);
}
$("play").textContent = playing ? "Pause" : "Play";
$("build").textContent = BUILD;
addEventListener("resize", size);
showWeapon();
levels();
restart();
size();
// The test harness steps the preview without waiting on the clock.
(window as any).surrenderWeapons = { sim, step, summary, guard };
requestAnimationFrame((now) => {
  last = now;
  tick(now);
});
