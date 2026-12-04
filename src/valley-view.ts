import type Phaser from "phaser";
import { activeObstacles, obstacleY } from "./valley";

// The amber roof is the collision footprint. Dimmer walls anchor it to the street.
export function drawValleyObstacles(ink: Phaser.GameObjects.Graphics, time: number) {
  ink.clear();
  for (const obstacle of activeObstacles(time)) {
    const centerY = obstacleY(obstacle, time);
    const left = obstacle.x - obstacle.width / 2;
    const right = obstacle.x + obstacle.width / 2;
    const top = centerY - obstacle.depth / 2;
    const bottom = centerY + obstacle.depth / 2;
    const rise = obstacle.kind === "tower" ? 32 : obstacle.kind === "hangar" ? 17 : 22;
    const offset = obstacle.x > 180 ? 11 : -11;

    ink.fillStyle(0x392337, 0.93).fillPoints([
      { x: left, y: bottom }, { x: right, y: bottom },
      { x: right + offset, y: bottom + rise }, { x: left + offset, y: bottom + rise },
    ], true);
    ink.lineStyle(1, 0x976174, 0.8)
      .lineBetween(left + offset, bottom + rise, right + offset, bottom + rise);
    for (let x = left + 12; x < right - 5; x += 18) {
      ink.lineBetween(x, bottom + 3, x + offset * 0.75, bottom + rise - 3);
    }

    ink.fillStyle(0x281a31, 0.96).fillRect(left, top, obstacle.width, obstacle.depth);
    ink.lineStyle(4, 0xff9366, 0.23).strokeRect(left, top, obstacle.width, obstacle.depth);
    ink.lineStyle(1.5, 0xffbc89, 1).strokeRect(left, top, obstacle.width, obstacle.depth);

    if (obstacle.kind === "tower") {
      const x = obstacle.x;
      ink.lineStyle(1, 0xdd97af, 0.78)
        .strokeRect(x - 27, top + 10, 54, 28)
        .strokeRect(x - 16, top + 15, 32, 18)
        .lineBetween(x - 16, top + 24, x + 16, top + 24);
    } else if (obstacle.kind === "hangar") {
      ink.lineStyle(1, 0xdd97af, 0.72);
      for (let y = top + 12; y < bottom - 8; y += 10) ink.lineBetween(left + 12, y, right - 12, y);
    } else {
      ink.lineStyle(1, 0xdd97af, 0.78);
      for (let x = left + 15; x < right - 12; x += 18) {
        ink.lineBetween(x - 5, top + 9, x + 5, bottom - 9)
          .lineBetween(x + 5, top + 9, x - 5, bottom - 9);
      }
    }
  }
}
