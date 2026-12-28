import type Phaser from "phaser";
import { hitLift, lift } from "./hit-flash";

type Point = [number, number];
export type Airframe = "striker" | "stalker" | "reaper";
const palettes = {
  striker: [0x68e7e3, 0x12343e, 0x1b5661],
  stalker: [0xb7ed78, 0x263b25, 0x496d36],
  // Gloss black, rimmed in cold silver so it still reads over the dark city (Edward, 2026-12-28).
  reaper: [0x8593b0, 0x040508, 0x0c0e14],
} as const;
/** How solid each hull is. Black that let the city through would look grey. */
const hullOpacity = { striker: 0.85, stalker: 0.85, reaper: 1 } as const;
/** The Reaper's red, for its engines, blade arms and canopy, and the light its gloss throws back. */
const reaperRed = 0xff2e24;
const reaperGloss = 0xf4f8ff;
/** Cracks are dark on a coloured hull and glow on the black one, where dark would not show. */
const crackInk = { striker: 0x080e17, stalker: 0x080e17, reaper: reaperRed } as const;

export function drawAirframe(
  ink: Phaser.GameObjects.Graphics,
  kind: Airframe,
  x: number,
  y: number,
  width: number,
  rotation: number,
  deploy: number,
  health: number,
  time: number,
  flash: boolean,
  alpha = 1,
  bladeAngle?: number,
) {
  const [edge, base, panel] = palettes[kind];
  const scale = width / 100,
    c = Math.cos(rotation),
    s = Math.sin(rotation);
  const point = ([a, b]: Point) => ({ x: x + (a * c - b * s) * scale, y: y + (a * s + b * c) * scale });
  const tone = (color: number) => (flash ? lift(color, hitLift.usual) : color);
  const poly = (pts: Point[], fill: number = base, opacity: number = hullOpacity[kind]) => {
    const p = pts.map(point);
    ink.fillStyle(tone(fill), opacity * alpha).fillPoints(p, true);
    ink.lineStyle(Math.max(0.65, scale * 1.4), tone(edge), alpha).strokePoints(p, true);
  };
  const line = (a: Point, b: Point, color: number = edge, w = 1.5, opacity = 1) => {
    const p = point(a),
      q = point(b);
    ink.lineStyle(Math.max(0.65, w * scale), color, opacity * alpha).lineBetween(p.x, p.y, q.x, q.y);
  };
  // Engines, canopy and blade joints: the airframe's own edge colour, but red on the Reaper.
  const glow = kind === "reaper" ? reaperRed : edge;
  for (const side of [-1, 1]) {
    const mirror = (pts: Point[]): Point[] => pts.map(([a, b]) => [a * side, b]);
    const fold = kind === "stalker" ? 1 - deploy : kind === "reaper" ? 1 - deploy : Math.abs(Math.sin(rotation)) * 0.5;
    const wing = (pts: Point[]): Point[] => mirror(pts.map(([a, b]) => [a * (1 - 0.32 * fold), b - 12 * fold]));
    poly(
      wing([
        [8, 12],
        [50, -25],
        [34, -30],
        [15, -17],
        [9, -34],
      ]),
    );
    poly(
      wing([
        [16, -8],
        [32, -23],
        [26, -5],
        [14, 5],
      ]),
      panel,
    );
    poly(
      mirror([
        [9, -13],
        [20, -25],
        [18, -38],
        [9, -33],
      ]),
      panel,
    );
    poly(
      mirror([
        [10, 2],
        [19, -4],
        [16, -15],
        [11, -11],
      ]),
      0x080e17,
    );
    const flame = 9 + 5 * Math.sin(time * 38 + side);
    poly(
      mirror([
        [9, -34],
        [18, -34],
        [13, -34 - flame],
      ]),
      glow,
      0.35,
    );
    line([side * 13, -35], [side * 13, -35 - flame * 0.65], 0xffffff, 2);
    if (kind === "stalker") {
      poly(
        wing([
          [23, -8],
          [43, 3],
          [36, 19],
          [23, 10],
        ]),
        panel,
      );
    }
    if (kind === "reaper") {
      const a = bladeAngle === undefined ? Math.PI / 2 + side * 0.55 : bladeAngle - rotation;
      const joint: Point = [side * (24 + 7 * deploy), -2 + 10 * deploy];
      const elbow: Point = [joint[0] + side * 9 * deploy, joint[1] + 12];
      const tip: Point = [elbow[0] + Math.cos(a) * 19, elbow[1] + Math.sin(a) * 19];
      line(joint, elbow, edge, 8);
      line(joint, elbow, base, 5);
      line(elbow, tip, edge, 9);
      line(elbow, tip, panel, 6);
      const p = point(elbow);
      ink.fillStyle(glow, alpha).fillCircle(p.x, p.y, Math.max(1, scale * 3));
      // The gloss: a hard white streak along each wing and a softer sheen beside it.
      const [streakIn, streakOut, sheenIn, sheenOut] = wing([
        [15, 3],
        [42, -21],
        [18, -12],
        [30, -22],
      ]);
      line(streakIn, streakOut, reaperGloss, 1.7, 0.9);
      line(sheenIn, sheenOut, reaperGloss, 3, 0.2);
    }
  }
  poly([
    [0, 43],
    [-10, 14],
    [-12, -17],
    [-8, -35],
    [8, -35],
    [12, -17],
    [10, 14],
  ]);
  poly(
    [
      [0, 28],
      [-5, 12],
      [-5, 0],
      [5, 0],
      [5, 12],
    ],
    glow,
    0.65,
  );
  if (kind === "reaper") {
    line([-7, -30], [-7, 10], reaperGloss, 2.2, 0.85);
    line([-4, 18], [-1, 32], reaperGloss, 1.8, 0.7);
  }
  line([-5, -20], [5, -20], edge, 2);
  if (health < 0.67) {
    line([-24, -14], [-16, -4], crackInk[kind], 3);
    line([-16, -4], [-22, 6], crackInk[kind], 3);
  }
  if (health < 0.34) {
    line([10, -17], [19, -7], 0xffb36c, 2);
    const p = point([20 + 5 * Math.sin(time * 27), -8 + 5 * Math.cos(time * 31)]);
    ink.fillStyle(0xffd9a0, alpha).fillCircle(p.x, p.y, 1.5);
  }
}

export function drawBastionBase(ink: Phaser.GameObjects.Graphics, x: number, y: number, alive: boolean) {
  const p = [
    [-38, -9],
    [-28, -14],
    [28, -14],
    [38, -9],
    [38, 9],
    [28, 14],
    [-28, 14],
    [-38, 9],
  ].map(([a, b]) => ({ x: x + a, y: y + b }));
  ink.fillStyle(alive ? 0x28223e : 0x292e30, 1).fillPoints(p, true);
  ink.lineStyle(1.3, alive ? 0xb39af9 : 0x665a70, 1).strokePoints(p, true);
  ink.lineStyle(1, 0x7563ad, 0.8).strokeRect(x - 31, y - 9, 62, 18);
}
export function drawBastionTurret(
  ink: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  angle: number,
  hp: number,
  charge: number,
  recoil: number,
) {
  ink.fillStyle(hp > 0 ? 0x463564 : 0x292e30, 1).fillCircle(x, y, 10);
  ink.lineStyle(1.2, hp > 0 ? 0xb39af9 : 0x665a70, 1).strokeCircle(x, y, 10);
  if (hp <= 0) {
    ink.lineStyle(1, 0xa36c65, 1).lineBetween(x - 4, y - 4, x + 4, y + 4);
    return;
  }
  const length = 22 - recoil,
    dx = Math.cos(angle),
    dy = Math.sin(angle);
  for (const side of [-1, 1]) {
    const a = x - side * dy * 2.5,
      b = y + side * dx * 2.5;
    ink.lineStyle(3, 0xb39af9, 1).lineBetween(a, b, a + dx * length, b + dy * length);
  }
  if (charge >= 0) ink.fillStyle(0xe5c7ff, 1).fillCircle(x + dx * length, y + dy * length, 3);
}
