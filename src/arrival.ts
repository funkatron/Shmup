import type Phaser from "phaser";

// Coordinates across the wings, along the fuselage, and above the wing plane.
const vertices = [
  [0,11,0], [-4,1,0], [-10,-7,0], [-4,-5,0], [-1,-2,0],
  [1,-2,0], [4,-5,0], [10,-7,0], [4,1,0], [0,6,1],
  [-2,0,1], [2,0,1], [0,1,4], [-3,-5,0], [0,-10,0], [3,-5,0], [0,-6,3],
];
const outlines = [[0,1,2,3,4,5,6,7,8,0], [9,10,11,9], [9,12,10], [12,11],
  [1,3], [8,6], [13,14,15], [13,16,15], [16,14]];

export function drawArrival(g: Phaser.GameObjects.Graphics, fraction: number) {
  const t = fraction * fraction * (3 - 2 * fraction);
  const yaw = (1 - t) * Math.PI / 2, pitch = 0.08 + t * (Math.PI / 2 - 0.08);
  const scale = 1.3 + 12 * (1 - t) ** 2;
  g.clear();
  g.fillStyle(0x020812, 1 - t).fillRect(0, 0, 360, 480);
  drawFighterModel(g, { x: 180, y: 150 + 210 * t, yaw, pitch, scale, roll: 0, opacity: 1 });
}

export function drawFighterModel(g: Phaser.GameObjects.Graphics, pose: {
  x: number; y: number; yaw: number; pitch: number; roll: number; scale: number; opacity: number;
}) {
  const { x, y, yaw, pitch, roll, scale, opacity } = pose;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const points = vertices.map(([wing, body, height]) => {
    const across = wing * cy + body * sy;
    const along = body * cy - wing * sy;
    const vertical = -(along * sp + height * cp);
    return [x + (across * cr - vertical * sr) * scale, y + (across * sr + vertical * cr) * scale];
  });
  for (const [width, alpha] of [[4, 0.16], [1.2, 1]]) {
    g.lineStyle(width, 0x62fff4, alpha * opacity);
    for (const path of outlines) {
      g.beginPath();
      path.forEach((v, i) => i ? g.lineTo(points[v][0], points[v][1]) : g.moveTo(points[v][0], points[v][1]));
      g.strokePath();
    }
  }
}
