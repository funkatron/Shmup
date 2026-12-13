import type Phaser from "phaser";
import type { valleyCamera } from "./valley-camera";
import { activeObstacles, collapse, collapseSeconds, obstacleY, type ValleyBuildings } from "./valley";

type Point = { x: number; y: number };
const lerp = (a: Point, b: Point, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const roofLine = 0xffbc89;
const flashLine = 0xffffff;
const wallLine = 0x976174;
const dustColor = 0xb79a8a;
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

/** Edge segments breaking off the sinking roof, and dust rising at the base. */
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
  const center = base.reduce((sum, point) => ({ x: sum.x + point.x / base.length, y: sum.y + point.y / base.length }), {
    x: 0,
    y: 0,
  });
  const width = Math.abs(base[1].x - base[0].x) * (0.8 + 0.6 * progress);
  const depth = Math.abs(base[2].y - base[1].y) * (0.6 + 0.6 * progress);
  ink.fillStyle(dustColor, 0.3 * (1 - progress)).fillEllipse(center.x, center.y, width, depth);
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
    const height = obstacle.kind === "tower" ? 86 : obstacle.kind === "hangar" ? 39 : 54;
    const roof = [
      { x: left, y: roofTop },
      { x: right, y: roofTop },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ];
    const base = roof.map((point) => camera.streetBelow(point.x, point.y, height));
    const age = buildings?.fallenFor(obstacle, time);
    const fallen = age === undefined ? undefined : collapse(age);
    if (fallen?.done) {
      drawRubble(ink, roof, base);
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
      drawCrumble(ink, top, base, age);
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
    } else if (obstacle.kind === "hangar") {
      ink.lineStyle(1, 0xdd97af, 0.72);
      for (let y = roofTop + 12; y < bottom - 8; y += 10) ink.lineBetween(left + 12, y, right - 12, y);
    } else {
      ink.lineStyle(1, 0xdd97af, 0.78);
      for (let x = left + 15; x < right - 12; x += 18) {
        ink.lineBetween(x - 5, roofTop + 9, x + 5, bottom - 9).lineBetween(x + 5, roofTop + 9, x - 5, bottom - 9);
      }
    }
  }
}
