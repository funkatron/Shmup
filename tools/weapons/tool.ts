// Weapon editor for Surrender. The missile rules are the game's own (src/missile-flight.ts),
// flown here with an edited copy of the game's numbers.
import {
  missileBearing,
  missileExhaustPower,
  missileRules,
  missileSpeed,
  missileTurn,
  missileVolley,
  type MissileRules,
} from "../../src/missile-flight";
import {
  radarCrosses,
  radarForLevel,
  radarHalfAngle,
  radarNose,
  radarRange,
  radarSweep,
} from "../../src/missile-radar";

declare const BUILD: string;
const W = 360,
  H = 480,
  KEY = "surrender.weapons.v1",
  STEP = 1 / 60;
const $ = (id: string) => document.getElementById(id)!;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Values = Record<string, number>;
type Param = {
  key: string;
  label: string;
  group: string;
  def: number;
  min: number;
  max: number;
  step: number;
  unit: string;
};
const R = (
  key: string,
  label: string,
  group: string,
  def: number,
  min: number,
  max: number,
  step: number,
  unit = "",
): Param => ({ key, label, group, def, min, max, step, unit });
const g = missileRules;
const params: Param[] = [
  R("cooldown", "Time between volleys", "Volley", g.cooldownSeconds, 0.2, 3, 0.02, "s"),
  R("count1", "Missiles in a volley at level 1", "Volley", g.volleyCounts[0], 1, 12, 1),
  R("count2", "Missiles in a volley at level 2", "Volley", g.volleyCounts[1], 1, 12, 1),
  R("count3", "Missiles in a volley at level 3", "Volley", g.volleyCounts[2], 1, 12, 1),
  R("count4", "Missiles in a volley at level 4", "Volley", g.volleyCounts[3], 1, 12, 1),
  R("spread", "Spread of the fan", "Volley", g.spreadDegrees, 0, 180, 5, "°"),
  R("spacing", "Gap between missiles on the fighter", "Volley", g.railSpacing, 0, 20, 1, "px"),
  R("ignition", "Ignition time before leaving the fighter", "Flight", g.ignitionSeconds, 0, 1, 0.02, "s"),
  R("speed", "Full speed", "Flight", g.speed, 100, 1000, 10, "px/s"),
  R("launchShare", "Speed on leaving the fighter", "Flight", g.launchSpeedShare * 100, 0, 100, 5, "%"),
  R("acceleration", "Time to reach full speed", "Flight", g.accelerationSeconds, 0, 1.5, 0.02, "s"),
  R("lifetime", "Burns out after", "Flight", g.lifetimeSeconds, 0.5, 6, 0.01, "s"),
  R("homingDelay", "Straight flight before homing", "Homing", g.homingDelaySeconds, 0, 1.5, 0.02, "s"),
  R("turn", "Turn rate", "Homing", g.turnDegreesPerSecond, 0, 720, 10, "°/s"),
  R("damage", "Damage per missile (a cannon bolt deals 1)", "Damage", g.damage, 1, 20, 1),
  R("trail", "Trail length", "Exhaust", g.trailSeconds, 0, 3, 0.1, "s"),
  R("plume", "Plume length", "Exhaust", g.plumeLength, 4, 40, 1, "px"),
  R("boost", "Extra plume at ignition", "Exhaust", g.ignitionBoost * 100, 0, 400, 10, "%"),
  R("boostFade", "Time for the plume to settle", "Exhaust", g.boostFadeSeconds, 0, 1.5, 0.05, "s"),
];
const rulesFrom = (v: Values): MissileRules => ({
  cooldownSeconds: v.cooldown,
  volleyCounts: [v.count1, v.count2, v.count3, v.count4],
  spreadDegrees: v.spread,
  railSpacing: v.spacing,
  ignitionSeconds: v.ignition,
  speed: v.speed,
  launchSpeedShare: v.launchShare / 100,
  accelerationSeconds: v.acceleration,
  homingDelaySeconds: v.homingDelay,
  turnDegreesPerSecond: v.turn,
  lifetimeSeconds: v.lifetime,
  damage: v.damage,
  trailSeconds: v.trail,
  plumeLength: v.plume,
  ignitionBoost: v.boost / 100,
  boostFadeSeconds: v.boostFade,
});

// ---------- saved state ----------
type Saved = { missiles?: Values; level?: number; target?: string };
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
const read = (): Values =>
  Object.fromEntries(
    params.map((q) => {
      const kept = saved.missiles?.[q.key];
      return [q.key, typeof kept === "number" ? clamp(kept, q.min, q.max) : q.def];
    }),
  );
let p = read(),
  rules = rulesFrom(p);
const changed = () => params.filter((q) => p[q.key] !== q.def);
const noSpace = new Set(["°", "%"]);
const show = (q: Param, v: number) => `${+v.toFixed(2)}${q.unit ? (noSpace.has(q.unit) ? "" : " ") + q.unit : ""}`;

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

// ---------- simulation ----------
type Missile = {
  x: number;
  y: number;
  rotation: number;
  age: number;
  offset: number;
  heading: number;
  homing: boolean;
  launched: boolean;
  points: { x: number; y: number; time: number }[];
};
const respawnSeconds = 1;
const sim = {
  ship: { x: 180, y: 420 },
  missiles: [] as Missile[],
  cooldown: 0.4,
  time: 0,
  target: { x: 180, y: restY, hp: 0, alive: false, since: 0, away: 0, flash: 0, hits: 0 },
  locked: false,
  lastKill: null as { seconds: number; hits: number } | null,
};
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
  sim.cooldown = 0.4;
  sim.time = 0;
  sim.lastKill = null;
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
function step(dt: number) {
  sim.time += dt;
  const t = sim.target;
  if (t.alive) moveTarget();
  else if (kind.id !== "none" && (t.away += dt) >= respawnSeconds) spawnTarget();
  t.flash = Math.max(0, t.flash - dt);
  // The radar's line locks a target it passes over, and the lock holds until the target is gone.
  const radar = radarForLevel(level),
    from = radarSweep(sim.time - dt, radar).angle,
    to = radarSweep(sim.time, radar).angle;
  if (t.alive && radarCrosses(radarNose(sim.ship), t, Math.max(kind.halfWidth, kind.halfHeight), from, to, radar))
    sim.locked = true;
  if (!t.alive) sim.locked = false;

  sim.cooldown -= dt;
  if (sim.cooldown <= 0) {
    sim.cooldown = rules.cooldownSeconds;
    for (const { offset, heading } of missileVolley(level, rules))
      sim.missiles.push({
        x: sim.ship.x + offset,
        y: sim.ship.y - 6,
        rotation: 0,
        age: 0,
        offset,
        heading,
        homing: sim.locked,
        launched: false,
        points: [],
      });
  }
  sim.missiles = sim.missiles.filter((m) => {
    m.age += dt;
    if (m.age < rules.ignitionSeconds) {
      m.x = sim.ship.x + m.offset;
      m.y = sim.ship.y - 6;
      return true;
    }
    const flight = m.age - rules.ignitionSeconds;
    if (!m.launched) {
      m.launched = true;
      m.x = sim.ship.x + m.offset;
      m.y = sim.ship.y - 6;
      m.rotation = m.heading;
    }
    if (!t.alive) m.homing = false;
    if (m.homing && flight >= rules.homingDelaySeconds)
      m.rotation = missileTurn(m.rotation, missileBearing(m, t), dt, rules);
    const travel = missileSpeed(flight, rules) * dt;
    m.x += Math.sin(m.rotation) * travel;
    m.y -= Math.cos(m.rotation) * travel;
    m.points.push({ x: m.x, y: m.y, time: m.age });
    while (m.points.length && m.points[0].time < m.age - rules.trailSeconds) m.points.shift();
    if (t.alive && Math.abs(m.x - t.x) <= kind.halfWidth && Math.abs(m.y - t.y) <= kind.halfHeight) {
      t.hp -= rules.damage;
      t.hits++;
      t.flash = 0.12;
      if (t.hp <= 0) {
        t.alive = false;
        t.away = 0;
        sim.lastKill = { seconds: sim.time - t.since, hits: t.hits };
      }
      return false;
    }
    return !(m.y < -5 || m.x < -12 || m.x > W + 12 || m.y > H + 12 || m.age > rules.lifetimeSeconds);
  });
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
// The fighter and missile outlines, as traced in src/beam.ts (32 × 32 and 10 × 16 boxes).
const fighterTraces = [
  [16, 5, 20, 15, 26, 23, 20, 21, 17, 18, 15, 18, 12, 21, 6, 23, 12, 15, 16, 5],
  [12, 15, 11, 20],
  [20, 15, 21, 20],
  [16, 10, 18, 16, 14, 16, 16, 10],
  [13, 21, 16, 26, 19, 21],
];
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
    sweep = radarSweep(sim.time, radar),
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
  const travelled = Math.min(1, sweep.passSeconds / (radar.passSeconds * 0.8));
  c.globalAlpha = 0.8 * (1 - travelled) + 0.1;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(nose.x, nose.y, Math.max(1, range * travelled), up - half, up + half);
  c.stroke();
  c.globalAlpha = 1;
  segment(
    nose.x,
    nose.y,
    nose.x + Math.sin(sweep.angle) * range,
    nose.y - Math.cos(sweep.angle) * range,
    1.8,
    radarGreen,
    1,
  );
  const t = sim.target;
  if (!sim.locked || !t.alive) return;
  c.setLineDash([3, 5]);
  segment(nose.x, nose.y, t.x, t.y, 1.5, "#ffae57", 0.8);
  c.setLineDash([]);
}
function frame() {
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.fillStyle = "#07060f";
  c.fillRect(0, 0, W, H);
  c.lineJoin = c.lineCap = "round";
  drawTarget();
  for (const m of sim.missiles) drawMissile(m);
  c.strokeStyle = "#62fff4";
  c.lineWidth = 1.4;
  for (const trace of fighterTraces) line(trace, sim.ship.x - 16, sim.ship.y - 16);
  drawRadar();
}

// ---------- text ----------
const text = {
  locked: "Locked: missiles home.",
  unlocked: "No lock: missiles fly straight.",
  noTarget: "No target: missiles fly straight.",
  noKill: "No kill yet",
};
function stats() {
  const count = missileVolley(level, rules).length,
    perSecond = (count * rules.damage) / rules.cooldownSeconds;
  const lock = kind.id === "none" ? text.noTarget : sim.locked ? text.locked : text.unlocked;
  const kill = sim.lastKill
    ? `Last kill: ${sim.lastKill.seconds.toFixed(1)} s, ${sim.lastKill.hits} hits`
    : kind.id === "none"
      ? ""
      : text.noKill;
  $("stats").textContent =
    `${count} a volley · up to ${+perSecond.toFixed(1)} damage/s · ${lock}${kill ? " · " + kill : ""}`;
}
function mark() {
  for (const q of params)
    $("p-" + q.key)
      .closest(".row")!
      .classList.toggle("diff", p[q.key] !== q.def);
  const n = changed().length;
  $("state").textContent = n ? `${n} changed from the game` : "As in the game";
  ($("reset") as HTMLButtonElement).disabled = !n;
}
function controls() {
  const groups = [...new Set(params.map((q) => q.group))];
  $("controls").innerHTML = groups
    .map(
      (group) =>
        `<fieldset><legend>${group}</legend>${params
          .filter((q) => q.group === group)
          .map(
            (q) =>
              `<div class="row"><label for="p-${q.key}">${q.label}</label><output id="o-${q.key}">${show(q, p[q.key])}</output><input type="range" id="p-${q.key}" data-k="${q.key}" min="${q.min}" max="${q.max}" step="${q.step}" value="${p[q.key]}"><span class="game">game: ${show(q, q.def)}</span></div>`,
          )
          .join("")}</fieldset>`,
    )
    .join("");
  mark();
}
$("controls").addEventListener("input", (event) => {
  const el = event.target as HTMLInputElement,
    key = el.dataset.k;
  const q = params.find((x) => x.key === key);
  if (!key || !q) return;
  p[key] = +el.value;
  rules = rulesFrom(p);
  $("o-" + key).textContent = show(q, p[key]);
  saved.missiles = Object.fromEntries(changed().map((x) => [x.key, p[x.key]]));
  store();
  mark();
  $("status").textContent = "";
});
$("reset").onclick = () => {
  delete saved.missiles;
  store();
  p = read();
  rules = rulesFrom(p);
  controls();
  restart();
  $("status").textContent = "Missiles are back to the game's values.";
};
const summary = () => {
  const lines = [`Surrender weapons, build ${BUILD}`];
  if (!changed().length) return lines.concat("Changed: none").join("\n");
  lines.push("Missiles:", ...changed().map((q) => `- ${q.label}: ${show(q, p[q.key])} (game ${show(q, q.def)})`));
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
controls();
levels();
restart();
size();
// The test harness steps the preview without waiting on the clock.
(window as any).surrenderWeapons = { sim, step };
requestAnimationFrame((now) => {
  last = now;
  tick(now);
});
