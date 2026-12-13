import type Phaser from "phaser";
import type { valleyCamera } from "./valley-camera";
import { activeObstacles, obstacleY } from "./valley";

// The amber roof is the collision footprint. Dimmer walls anchor it to the street.
export function drawValleyObstacles(
  ink: Phaser.GameObjects.Graphics,
  time: number,
  shift: number,
  camera: ReturnType<typeof valleyCamera>,
) {
  ink.clear();
  for (const obstacle of activeObstacles(time).reverse()) {
    const centerY = obstacleY(obstacle, time);
    const centerX = obstacle.x + shift;
    const left = centerX - obstacle.width / 2;
    const right = centerX + obstacle.width / 2;
    const top = centerY - obstacle.depth / 2;
    const bottom = centerY + obstacle.depth / 2;
    const height = obstacle.kind === "tower" ? 86 : obstacle.kind === "hangar" ? 39 : 54;
    const roof = [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ];
    const base = roof.map((point) => camera.streetBelow(point.x, point.y, height));
    for (let side = 0; side < roof.length; side++) {
      const next = (side + 1) % roof.length;
      const a = roof[side],
        b = roof[next],
        c = base[next],
        d = base[side];
      const outward = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x);
      if (outward >= 0) continue;
      ink.fillStyle(side % 2 ? 0x302036 : 0x41273f, 0.96).fillPoints([a, b, c, d], true);
      ink.lineStyle(1, 0x976174, 0.66).lineBetween(d.x, d.y, c.x, c.y);
      const bays = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 18);
      for (let bay = 1; bay < bays; bay++) {
        const u = bay / bays;
        ink.lineBetween(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, d.x + (c.x - d.x) * u, d.y + (c.y - d.y) * u);
      }
    }

    ink.fillStyle(0x281a31, 0.96).fillRect(left, top, obstacle.width, obstacle.depth);
    ink.lineStyle(4, 0xff9366, 0.23).strokeRect(left, top, obstacle.width, obstacle.depth);
    ink.lineStyle(1.5, 0xffbc89, 1).strokeRect(left, top, obstacle.width, obstacle.depth);

    if (obstacle.kind === "tower") {
      const x = centerX;
      ink
        .lineStyle(1, 0xdd97af, 0.78)
        .strokeRect(x - 27, top + 10, 54, 28)
        .strokeRect(x - 16, top + 15, 32, 18)
        .lineBetween(x - 16, top + 24, x + 16, top + 24);
    } else if (obstacle.kind === "hangar") {
      ink.lineStyle(1, 0xdd97af, 0.72);
      for (let y = top + 12; y < bottom - 8; y += 10) ink.lineBetween(left + 12, y, right - 12, y);
    } else {
      ink.lineStyle(1, 0xdd97af, 0.78);
      for (let x = left + 15; x < right - 12; x += 18) {
        ink.lineBetween(x - 5, top + 9, x + 5, bottom - 9).lineBetween(x + 5, top + 9, x - 5, bottom - 9);
      }
    }
  }
}
