import type Phaser from "phaser";
import type { valleyCamera } from "./valley-camera";
import { activeObstacles, aftermath, collapse, collapseSeconds, obstacleY, type ValleyBuildings } from "./valley";
import { pylonBolts, pylonPulse, pylonRules } from "./pylon";

type Point = { x: number; y: number };
const lerp = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const roofLine = 0xffbc89;
const flashLine = 0xffffff;
const wallLine = 0x976174;
const dustColor = 0xb79a8a;
const emberColor = 0xff9366;
const debrisFill = 0x41273f;
const debrisPieces = 12;
const plumePuffs = 7;
const smokeColor = 0x5a4250;
const emberCount = 7;
// The killing hit washes the whole roof white before it gives way.
const flashFillAlpha = 0.55;
// Rubble rises a little off the street: alternating low and lower points along each edge.
const rubbleHeights = [0.04, 0.13];
const rubbleSteps = 5;

/** Low broken outline left where a building stood. */
function drawRubble(ink: Phaser.GameObjects.Graphics, roof: Point[], base: Point[]) {
  const outline: Point[] = [];
  for (let side = 0; side < base.length; side++) {
    const next = (side + 1) % base.length;
    for (let step = 0; step < rubbleSteps; step++) {
      const u = step / rubbleSteps;
      const street = lerp(base[side], base[next], u);
      const high = lerp(roof[side], roof[next], u);
      outline.push(lerp(street, high, rubbleHeights[step % 2]));
    }
  }
  ink.fillStyle(0x281a31, 0.9).fillPoints(base, true);
  ink.lineStyle(1, wallLine, 0.85).strokePoints(outline, true);
}

/** A repeatable pseudo-random value in [0, 1), so each building breaks the same way every frame. */
function scatter(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function centerOf(points: Point[]) {
  return points.reduce((sum, point) => ({ x: sum.x + point.x / points.length, y: sum.y + point.y / points.length }), {
    x: 0,
    y: 0,
  });
}

/** Roof slabs thrown off the edges by the blast, arcing out and down to the street. */
function drawDebris(ink: Phaser.GameObjects.Graphics, roof: Point[], base: Point[], age: number, seed: number) {
  const { debris, debrisFade } = aftermath(age);
  if (debrisFade <= 0) return;
  const middle = centerOf(roof);
  for (let piece = 0; piece < debrisPieces; piece++) {
    const side = piece % roof.length;
    const next = (side + 1) % roof.length;
    const along = 0.15 + 0.7 * scatter(seed + piece);
    const start = lerp(roof[side], roof[next], along);
    const street = lerp(base[side], base[next], along);
    const outX = start.x - middle.x;
    const outY = start.y - middle.y;
    const outLength = Math.hypot(outX, outY) || 1;
    const reach = 18 + 34 * scatter(seed + piece * 3.1);
    const landing = { x: street.x + (outX / outLength) * reach, y: street.y + (outY / outLength) * reach };
    const arc = (10 + 16 * scatter(seed + piece * 5.7)) * 4 * debris * (1 - debris);
    const at = lerp(start, landing, debris);
    const size = 3.5 + 4 * scatter(seed + piece * 7.3);
    const turn = (scatter(seed + piece * 9.1) - 0.5) * 9 * debris;
    const corners = [
      [-size, -size * 0.6],
      [size, -size * 0.6],
      [size, size * 0.6],
      [-size, size * 0.6],
    ].map(([x, y]) => ({
      x: at.x + x * Math.cos(turn) - y * Math.sin(turn),
      y: at.y - arc + x * Math.sin(turn) + y * Math.cos(turn),
    }));
    ink.fillStyle(debrisFill, debrisFade).fillPoints(corners, true);
    ink.lineStyle(1, roofLine, debrisFade).strokePoints(corners, true);
  }
}

/** A dust cloud that billows up from the street, toward and past the old roof, then thins out over the rubble. */
function drawPlume(ink: Phaser.GameObjects.Graphics, roof: Point[], base: Point[], age: number, seed: number) {
  const { rise, dust } = aftermath(age);
  if (dust <= 0) return;
  const street = centerOf(base);
  const top = centerOf(roof);
  // "Up" is from the street toward the roof in this camera, not straight up the screen.
  const up = { x: top.x - street.x, y: top.y - street.y };
  const width = Math.abs(base[1].x - base[0].x);
  ink
    .fillStyle(dustColor, 0.3 * dust)
    .fillEllipse(street.x, street.y, width * (1 + 0.9 * rise), width * (0.45 + 0.4 * rise));
  for (let puff = 0; puff < plumePuffs; puff++) {
    const spread = scatter(seed + puff * 2.3);
    const height = rise * (0.35 + 0.95 * spread);
    const side = (puff / (plumePuffs - 1) - 0.5) * width * (0.5 + 0.5 * rise);
    const x = street.x + up.x * height + side;
    const y = street.y + up.y * height;
    const radius = width * (0.12 + 0.2 * rise) * (0.6 + 0.7 * scatter(seed + puff * 8.9));
    ink.fillStyle(smokeColor, 0.3 * dust).fillCircle(x, y + radius * 0.25, radius);
    ink.fillStyle(dustColor, 0.26 * dust).fillCircle(x - radius * 0.2, y - radius * 0.2, radius * 0.75);
  }
}

/** Embers glowing in the rubble while the dust settles. */
function drawEmbers(ink: Phaser.GameObjects.Graphics, base: Point[], age: number, seed: number) {
  const { embers } = aftermath(age);
  if (embers <= 0) return;
  for (let ember = 0; ember < emberCount; ember++) {
    const across = lerp(base[0], base[1], 0.15 + 0.7 * scatter(seed + ember * 4.7));
    const down = lerp(base[3], base[2], 0.15 + 0.7 * scatter(seed + ember * 4.7));
    const at = lerp(across, down, 0.2 + 0.6 * scatter(seed + ember * 6.1));
    const flicker = 0.55 + 0.45 * Math.sin(age * 11 + ember * 2.1);
    ink.fillStyle(emberColor, embers * flicker).fillCircle(at.x, at.y, 1.6);
  }
}

/** Edge segments breaking off the sinking roof. */
function drawCrumble(ink: Phaser.GameObjects.Graphics, top: Point[], base: Point[], age: number) {
  const progress = Math.min(1, age / collapseSeconds);
  for (let side = 0; side < top.length; side++) {
    const next = (side + 1) % top.length;
    const fall = { x: (base[side].x - top[side].x) * progress, y: (base[side].y - top[side].y) * progress };
    for (const [from, to, drift] of [
      [0.1, 0.35, -1],
      [0.6, 0.85, 1],
    ]) {
      const a = lerp(top[side], top[next], from);
      const b = lerp(top[side], top[next], to);
      const dx = fall.x + drift * 8 * progress;
      ink
        .lineStyle(1.5, roofLine, 1 - progress)
        .lineBetween(a.x + dx, a.y + fall.y, b.x + dx, b.y + fall.y + drift * 4 * progress);
    }
  }
}

// An energy gate: an emitter spire at each end and forking arcs striking between them across the collision footprint.
function drawPylon(
  ink: Phaser.GameObjects.Graphics,
  left: number,
  right: number,
  centerY: number,
  depth: number,
  camera: ReturnType<typeof valleyCamera>,
  time: number,
  gate: number,
) {
  const pulse = pylonPulse(time);
  const { emitterInset, emitterRadius, emitterHeight, gateHeight, bright, shadow, fill } = pylonRules;
  // The field covers exactly the footprint that hits the fighter, so no gap between the arcs looks safe.
  ink.fillStyle(shadow, pylonRules.fieldAlpha * pulse).fillRect(left, centerY - depth / 2, right - left, depth);
  ink.lineStyle(1, shadow, pylonRules.fieldEdgeAlpha).strokeRect(left, centerY - depth / 2, right - left, depth);
  const emitters = [left + emitterInset, right - emitterInset];
  for (const bolt of pylonBolts(emitters[0], emitters[1], centerY, depth / 2, time, gate)) {
    const alpha = bolt.strength * pulse;
    ink.lineStyle(bolt.fork ? 3 : 5, shadow, 0.3 * alpha).strokePoints(bolt.points);
    ink.lineStyle(bolt.fork ? 1 : 1.6, bright, alpha).strokePoints(bolt.points);
  }
  for (const x of emitters) {
    // One vertical spire: its base on the street, its tip above the arcs, all on the world line through the
    // emitter, so it leans with the camera exactly as the buildings beside it do.
    const tip = camera.atHeight(x, centerY, gateHeight, emitterHeight);
    const base = [
      [-emitterRadius, 0],
      [0, -emitterRadius],
      [emitterRadius, 0],
      [0, emitterRadius],
    ].map(([dx, dy]) => camera.streetBelow(x + dx, centerY + dy, gateHeight));
    for (let side = 0; side < base.length; side++) {
      const next = base[(side + 1) % base.length];
      ink.fillStyle(fill, 0.96).fillPoints([base[side], next, tip], true);
      ink.lineStyle(1, side % 2 ? shadow : bright, 0.9).strokePoints([base[side], tip, next]);
    }
    ink.lineStyle(1, shadow, 0.8).strokePoints(base, true);
    ink.fillStyle(bright, pulse).fillCircle(x, centerY, 2.5);
  }
}

// The amber roof is the collision footprint. Dimmer walls anchor it to the street.
export function drawValleyObstacles(
  ink: Phaser.GameObjects.Graphics,
  time: number,
  shift: number,
  camera: ReturnType<typeof valleyCamera>,
  buildings?: ValleyBuildings,
) {
  ink.clear();
  for (const obstacle of activeObstacles(time).reverse()) {
    const centerY = obstacleY(obstacle, time);
    const centerX = obstacle.x + shift;
    const left = centerX - obstacle.width / 2;
    const right = centerX + obstacle.width / 2;
    const roofTop = centerY - obstacle.depth / 2;
    const bottom = centerY + obstacle.depth / 2;
    if (obstacle.kind === "pylon") {
      drawPylon(ink, left, right, centerY, obstacle.depth, camera, time, obstacle.entry);
      continue;
    }
    const height = obstacle.kind === "tower" ? 86 : 39;
    const roof = [
      { x: left, y: roofTop },
      { x: right, y: roofTop },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ];
    const base = roof.map((point) => camera.streetBelow(point.x, point.y, height));
    const age = buildings?.fallenFor(obstacle, time);
    const fallen = age === undefined ? undefined : collapse(age);
    if (fallen?.done && age !== undefined) {
      drawRubble(ink, roof, base);
      if (!aftermath(age).over) {
        drawEmbers(ink, base, age, obstacle.entry);
        drawDebris(ink, roof, base, age, obstacle.entry);
        drawPlume(ink, roof, base, age, obstacle.entry);
      }
      continue;
    }
    // A collapsing building sinks: its roof slides down its walls toward the street.
    const top = roof.map((point, index) => lerp(point, base[index], fallen?.sink ?? 0));
    for (let side = 0; side < top.length; side++) {
      const next = (side + 1) % top.length;
      const a = top[side],
        b = top[next],
        c = base[next],
        d = base[side];
      const outward = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x);
      if (outward >= 0) continue;
      ink.fillStyle(side % 2 ? 0x302036 : 0x41273f, 0.96).fillPoints([a, b, c, d], true);
      ink.lineStyle(1, wallLine, 0.66).lineBetween(d.x, d.y, c.x, c.y);
      const bays = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 18);
      for (let bay = 1; bay < bays; bay++) {
        const u = bay / bays;
        ink.lineBetween(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, d.x + (c.x - d.x) * u, d.y + (c.y - d.y) * u);
      }
    }

    if (fallen && age !== undefined) {
      ink.fillStyle(0x281a31, 0.96).fillPoints(top, true);
      ink.lineStyle(1.5, fallen.flash > 0 ? flashLine : roofLine, Math.max(fallen.flash, 1 - fallen.sink));
      ink.strokePoints(top, true);
      if (fallen.flash > 0) ink.fillStyle(flashLine, flashFillAlpha * fallen.flash).fillPoints(top, true);
      drawCrumble(ink, top, base, age);
      drawDebris(ink, roof, base, age, obstacle.entry);
      drawPlume(ink, roof, base, age, obstacle.entry);
      continue;
    }

    ink.fillStyle(0x281a31, 0.96).fillRect(left, roofTop, obstacle.width, obstacle.depth);
    ink.lineStyle(4, 0xff9366, 0.23).strokeRect(left, roofTop, obstacle.width, obstacle.depth);
    ink.lineStyle(1.5, roofLine, 1).strokeRect(left, roofTop, obstacle.width, obstacle.depth);

    if (obstacle.kind === "tower") {
      const x = centerX;
      ink
        .lineStyle(1, 0xdd97af, 0.78)
        .strokeRect(x - 27, roofTop + 10, 54, 28)
        .strokeRect(x - 16, roofTop + 15, 32, 18)
        .lineBetween(x - 16, roofTop + 24, x + 16, roofTop + 24);
    } else {
      ink.lineStyle(1, 0xdd97af, 0.72);
      for (let y = roofTop + 12; y < bottom - 8; y += 10) ink.lineBetween(left + 12, y, right - 12, y);
    }
  }
}
