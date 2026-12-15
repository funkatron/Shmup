import type Phaser from "phaser";
import { fighterScale } from "./fighter-shape";

// The lambda wing fighter of src/fighter-shape.ts as a model, in that outline's design units. Coordinates run
// across the wings, along the fuselage, and above the wing plane. A `scale` is playfield pixels per unit, so
// `fighterScale` draws it the size of the sprite.
const vertices = [
  [0, 14, 0],
  [2, 8, 0],
  [4, 3, 0],
  [13, -5, 0],
  [13, -7.5, 0],
  [6, -4.5, 0],
  [5, -10, 0],
  [2, -8.5, 0],
  [0, -11, 0],
  [-2, -8.5, 0],
  [-5, -10, 0],
  [-6, -4.5, 0],
  [-13, -7.5, 0],
  [-13, -5, 0],
  [-4, 3, 0],
  [-2, 8, 0],
  [0, 10, 1],
  [-1.3, 4, 1],
  [1.3, 4, 1],
  [0, 6, 3.5],
  [3, -3, 0],
  [-3, -3, 0],
  [3, -5, 0],
  [4.5, -9.5, 2.5],
  [3.5, -9, 0],
  [-3, -5, 0],
  [-4.5, -9.5, 2.5],
  [-3.5, -9, 0],
];
const outlines = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0],
  [16, 17, 18, 16],
  [16, 19, 17],
  [19, 18],
  [1, 20],
  [15, 21],
  [22, 23, 24],
  [25, 26, 27],
];
// The engines sit this far either side of the centre line, with their outlets this far behind the centre.
const engine = { across: 3.5, outlet: -9.5, halfWidth: 0.9 };
// The close-up at the start of the arrival, in pixels per unit on top of the sprite's own scale.
const arrivalCloseUp = 8.2;

export function drawArrival(g: Phaser.GameObjects.Graphics, fraction: number) {
  const t = fraction * fraction * (3 - 2 * fraction);
  const yaw = ((1 - t) * Math.PI) / 2,
    pitch = 0.08 + t * (Math.PI / 2 - 0.08);
  const scale = fighterScale + arrivalCloseUp * (1 - t) ** 2;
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
    const length = (1.6 + 9.75 * thrust) * pulse;
    const alpha = opacity * Math.min(1, thrust * 2);
    for (const side of [-1, 1]) {
      const wing = side * engine.across;
      const plume = [
        project([wing - engine.halfWidth, engine.outlet, 0.3]),
        project([wing, engine.outlet - 1.2 - length, 0.25]),
        project([wing + engine.halfWidth, engine.outlet, 0.3]),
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
      const core = project([wing, engine.outlet - length * 0.55, 0.3]);
      const outlet = project([wing, engine.outlet, 0.3]);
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
