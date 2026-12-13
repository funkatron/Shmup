import type Phaser from "phaser";

// Coordinates across the wings, along the fuselage, and above the wing plane.
const vertices = [
  [0, 11, 0],
  [-4, 1, 0],
  [-10, -7, 0],
  [-4, -5, 0],
  [-1, -2, 0],
  [1, -2, 0],
  [4, -5, 0],
  [10, -7, 0],
  [4, 1, 0],
  [0, 6, 1],
  [-2, 0, 1],
  [2, 0, 1],
  [0, 1, 4],
  [-3, -5, 0],
  [0, -10, 0],
  [3, -5, 0],
  [0, -6, 3],
];
const outlines = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 0],
  [9, 10, 11, 9],
  [9, 12, 10],
  [12, 11],
  [1, 3],
  [8, 6],
  [13, 14, 15],
  [13, 16, 15],
  [16, 14],
];

export function drawArrival(g: Phaser.GameObjects.Graphics, fraction: number) {
  const t = fraction * fraction * (3 - 2 * fraction);
  const yaw = ((1 - t) * Math.PI) / 2,
    pitch = 0.08 + t * (Math.PI / 2 - 0.08);
  const scale = 1.3 + 12 * (1 - t) ** 2;
  g.clear();
  g.fillStyle(0x020812, 1 - t).fillRect(0, 0, 360, 480);
  drawFighterModel(g, { x: 180, y: 150 + 210 * t, yaw, pitch, scale, roll: 0, opacity: 1 });
}

export function drawFighterModel(
  g: Phaser.GameObjects.Graphics,
  pose: {
    x: number;
    y: number;
    yaw: number;
    pitch: number;
    roll: number;
    scale: number;
    opacity: number;
    noseDown?: number;
    thrust?: number;
    time?: number;
  },
) {
  const { x, y, yaw, pitch, roll, scale, opacity } = pose;
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw);
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const cr = Math.cos(roll),
    sr = Math.sin(roll);
  const nose = pose.noseDown ?? 0;
  const cosNose = Math.cos(nose),
    sinNose = Math.sin(nose);
  const project = ([wing, body, height]: number[]) => {
    const alongBody = body * cosNose + height * sinNose;
    const raised = height * cosNose - body * sinNose;
    const across = wing * cy + alongBody * sy;
    const along = alongBody * cy - wing * sy;
    const vertical = -(along * sp + raised * cp);
    return [x + (across * cr - vertical * sr) * scale, y + (across * sr + vertical * cr) * scale];
  };
  const points = vertices.map(project);
  const thrust = pose.thrust ?? 0;
  if (thrust > 0) {
    const pulse = 0.91 + 0.09 * Math.sin((pose.time ?? 0) * 34);
    const length = (1.2 + 7.5 * thrust) * pulse;
    const alpha = opacity * Math.min(1, thrust * 2);
    for (const side of [-1, 1]) {
      const wing = side * 1.25;
      const plume = [
        project([wing - 0.65, -8.8, 0.3]),
        project([wing, -10 - length, 0.25]),
        project([wing + 0.65, -8.8, 0.3]),
      ];
      for (const [width, color, brightness] of [
        [7, 0x359cff, 0.18],
        [2.5, 0x53e5ff, 0.85],
      ]) {
        g.lineStyle(width, color, alpha * brightness);
        g.beginPath();
        g.moveTo(plume[0][0], plume[0][1]);
        g.lineTo(plume[1][0], plume[1][1]);
        g.lineTo(plume[2][0], plume[2][1]);
        g.strokePath();
      }
      const core = project([wing, -8.8 - length * 0.55, 0.3]);
      const outlet = project([wing, -8.8, 0.3]);
      g.lineStyle(2, 0xffe3a1, alpha).lineBetween(outlet[0], outlet[1], core[0], core[1]);
    }
  }
  for (const [width, alpha] of [
    [4, 0.16],
    [1.2, 1],
  ]) {
    g.lineStyle(width, 0x62fff4, alpha * opacity);
    for (const path of outlines) {
      g.beginPath();
      path.forEach((v, i) => (i ? g.lineTo(points[v][0], points[v][1]) : g.moveTo(points[v][0], points[v][1])));
      g.strokePath();
    }
  }
}
