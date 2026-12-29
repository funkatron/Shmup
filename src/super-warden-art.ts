// The Super Warden's moving parts, drawn live over its painted hull (hull-art.ts): six gun turrets that
// turn to what they fire at, and the nose doors that open on its beam cannon (Edward, 2026-12-28).
// Measured in playfield pixels from the hull's centre, at its shipped width.

import { hitLift, lift } from "./hit-flash";

type Point = { x: number; y: number };

/** The hull width these measurements are for. */
export const superWardenDrawnWidth = 300;

/**
 * Where the turrets sit, left to right. They stand under the lanes of the shipped curtain, so its shots
 * leave their barrels straight down.
 */
export const superWardenTurrets: readonly Point[] = [
  { x: -135, y: 6 },
  { x: -81, y: 16 },
  { x: -27, y: -14 },
  { x: 27, y: -14 },
  { x: 81, y: 16 },
  { x: 135, y: 6 },
];
/**
 * The two missile pods on its shoulders, left and right, that its curtains launch from (Edward, 2026-12-29:
 * "It would be cool if the missiles actually launched from some sort of missile pods on the boss").
 */
export const superWardenPods: readonly Point[] = [
  { x: -82, y: -21 },
  { x: 82, y: -21 },
];
/** A pod's box, its tubes, and how far below its middle the tubes' mouths are. */
export const podSize = { width: 50, height: 28, tubes: 3, tubeWidth: 11, mouth: 10 };
/** Seconds after a launch until the pods' doors are shut. */
const podCloseSeconds = 0.7;

/** Where tube `tube` of pod `pod` opens, from the hull's centre. */
export const podMouth = (pod: number, tube: number): Point => ({
  x: superWardenPods[pod].x + ((tube - (podSize.tubes - 1) / 2) * podSize.width) / podSize.tubes,
  y: superWardenPods[pod].y + podSize.mouth,
});

/** How far the pods are open, from 0 to 1, as a curtain's `warning` rises to 1 or `sinceLaunched` seconds after it left. */
export const podsOpen = (warning: number, sinceLaunched: number) =>
  Math.max(0, Math.min(1, Math.max(warning * 2.5, 2 * (1 - sinceLaunched / podCloseSeconds))));

export const turretRules = {
  /** From a turret's centre to its barrels' ends. */
  barrel: 20,
  /** How fast it turns, in radians per second. */
  turnRate: 5,
  /** Seconds its barrels flash after a shot. */
  flashSeconds: 0.14,
};
/** Straight down the screen, where a turret points before it has a target. */
export const turretRest = Math.PI / 2;

/** The middle of the nose, where the beam cannon's mouth shows between the open doors. */
export const superWardenMouth: Point = { x: 0, y: 54 };

/** Turns a turret at `angle` toward `target` by the shorter way, no faster than it can. */
export function turnTurret(angle: number, target: number, seconds: number) {
  const apart = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
  const most = turretRules.turnRate * seconds;
  return angle + Math.max(-most, Math.min(most, apart));
}

/** The drawing calls the parts need; a Phaser Graphics object has them. */
export type WardenInk = {
  fillStyle(color: number, alpha: number): unknown;
  fillPoints(points: Point[], close: boolean): unknown;
  fillCircle(x: number, y: number, radius: number): unknown;
  lineStyle(width: number, color: number, alpha: number): unknown;
  strokePoints(points: Point[], close: boolean): unknown;
  strokeCircle(x: number, y: number, radius: number): unknown;
  lineBetween(x1: number, y1: number, x2: number, y2: number): unknown;
};

/** How the moving parts stand now. */
export type SuperWardenPose = {
  /** Each turret's heading, in the order of `superWardenTurrets`. */
  turrets: readonly number[];
  /** How near the next shot is, from 0 to 1: the barrels' ends glow as it comes. */
  warning: number;
  /** Seconds since the last shots left. */
  sinceFired: number;
  /** How near a curtain is, from 0 to 1, and the seconds since the last one left: the pods open for it. */
  podWarning: number;
  sinceLaunched: number;
  /** How far the nose is open, from 0 to 1. */
  nose: number;
  /** Whether the beam is firing. */
  firing: boolean;
  /** The scene's clock in seconds, for the cannon's pulse. */
  time: number;
  /** Whether the hull is lit up by a hit. */
  hit: boolean;
};

const ink = {
  black: 0x0b0608,
  plate: 0x8a1519,
  deep: 0x35090d,
  edge: 0xff4a3d,
  steel: 0xd8c4c0,
  hot: 0xffb24a,
  white: 0xffffff,
};
type Tone = keyof typeof ink;
const turretSize = { ring: 12, dome: 7.5, barrelGap: 3.2, barrelWidth: 3 };

/** The right door of the nose, closed; the left mirrors it. It swings out about its hinge. */
const door: readonly Point[] = [
  { x: 0, y: 2 },
  { x: 24, y: 2 },
  { x: 31, y: 16 },
  { x: 29, y: 42 },
  { x: 20, y: 64 },
  { x: 0, y: 79 },
];
/** The raised panel on it. */
const doorPanel: readonly Point[] = [
  { x: 6, y: 10 },
  { x: 20, y: 10 },
  { x: 24, y: 20 },
  { x: 22, y: 40 },
  { x: 14, y: 56 },
  { x: 6, y: 62 },
];
const hinge: Point = { x: 30, y: 6 };
const doorSwing = { angle: 0.62, slide: 9 };

/** A point of the right-hand door with the nose `open` this far, before mirroring. */
export function doorPoint(point: Point, open: number): Point {
  const angle = -doorSwing.angle * open;
  const dx = point.x - hinge.x,
    dy = point.y - hinge.y;
  return {
    x: hinge.x + dx * Math.cos(angle) - dy * Math.sin(angle) + doorSwing.slide * open,
    y: hinge.y + dx * Math.sin(angle) + dy * Math.cos(angle),
  };
}

/** Draws the turrets and the nose of a Super Warden centred on `at`, at `scale` of its shipped size. */
export function drawSuperWardenParts(g: WardenInk, at: Point, scale: number, pose: SuperWardenPose) {
  const place = ({ x, y }: Point): Point => ({ x: at.x + x * scale, y: at.y + y * scale });
  const tone = (part: Tone) => (pose.hit ? lift(ink[part], hitLift.superWarden) : ink[part]);
  const shape = (points: Point[], fill: Tone, edge: Tone, width: number) => {
    g.fillStyle(tone(fill), 1);
    g.fillPoints(points.map(place), true);
    g.lineStyle(width * scale, tone(edge), 1);
    g.strokePoints(points.map(place), true);
  };
  const disc = (centre: Point, radius: number, color: number, alpha: number) => {
    const { x, y } = place(centre);
    g.fillStyle(color, alpha);
    g.fillCircle(x, y, radius * scale);
  };

  if (pose.nose > 0) {
    // The cannon's mouth: a glow that swells and pulses while it charges, and burns white while it fires.
    const pulse = pose.firing ? 1 : 0.75 + 0.25 * Math.sin(pose.time * 14);
    const heat = pose.nose * pulse;
    disc(superWardenMouth, 30, ink.edge, 0.3 * heat);
    disc(superWardenMouth, 20, ink.edge, 0.65 * heat);
    disc(superWardenMouth, 13, ink.hot, 0.9 * heat);
    disc(superWardenMouth, pose.firing ? 10 : 6, ink.white, heat);
  }
  for (const side of [-1, 1]) {
    const swung = (points: readonly Point[]) =>
      points.map((point) => {
        const { x, y } = doorPoint(point, pose.nose);
        return { x: side * x, y };
      });
    shape(swung(door), "black", "edge", 1.8);
    shape(swung(doorPanel), "plate", "edge", 1);
    const [from, to] = swung([
      { x: 9, y: 24 },
      { x: 21, y: 24 },
    ]).map(place);
    g.lineStyle(1.4 * scale, tone("deep"), 1);
    g.lineBetween(from.x, from.y, to.x, to.y);
  }

  superWardenPods.forEach((pod, index) => {
    const { width, height, tubes, tubeWidth } = podSize;
    const box = (x: number, y: number, w: number, h: number): Point[] => [
      { x: x - w / 2, y: y - h / 2 },
      { x: x + w / 2, y: y - h / 2 },
      { x: x + w / 2, y: y + h / 2 },
      { x: x - w / 2, y: y + h / 2 },
    ];
    const open = podsOpen(pose.podWarning, pose.sinceLaunched);
    shape(box(pod.x, pod.y, width, height), "black", "edge", 1.6);
    const flash = Math.max(0, 1 - pose.sinceLaunched / turretRules.flashSeconds);
    for (let tube = 0; tube < tubes; tube++) {
      const { x } = podMouth(index, tube);
      shape(box(x, pod.y, tubeWidth, height - 7), "deep", "edge", 0.8);
      if (open > 0) disc({ x, y: pod.y }, 4.5, ink.hot, 0.35 * open + 0.6 * pose.podWarning);
      if (flash > 0) disc(podMouth(index, tube), 9 * flash, ink.white, flash);
    }
    // Two doors meet across the tubes and slide apart, up and down.
    const leaf = ((height - 4) / 2) * (1 - open);
    if (leaf < 0.5) return;
    for (const side of [-1, 1])
      shape(box(pod.x, pod.y + side * ((height - 4) / 2 - leaf / 2), width - 4, leaf), "plate", "edge", 1);
  });

  superWardenTurrets.forEach((mount, index) => {
    const angle = pose.turrets[index] ?? turretRest;
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    const { x, y } = place(mount);
    g.fillStyle(tone("black"), 1);
    g.fillCircle(x, y, turretSize.ring * scale);
    g.lineStyle(1.6 * scale, tone("edge"), 1);
    g.strokeCircle(x, y, turretSize.ring * scale);
    for (const offset of [-turretSize.barrelGap, turretSize.barrelGap]) {
      const root = { x: mount.x - dy * offset, y: mount.y + dx * offset };
      const from = place(root),
        to = place({ x: root.x + dx * turretRules.barrel, y: root.y + dy * turretRules.barrel });
      g.lineStyle(turretSize.barrelWidth * scale, tone("steel"), 1);
      g.lineBetween(from.x, from.y, to.x, to.y);
    }
    g.fillStyle(tone("plate"), 1);
    g.fillCircle(x, y, turretSize.dome * scale);
    g.lineStyle(1.2 * scale, tone("edge"), 1);
    g.strokeCircle(x, y, turretSize.dome * scale);
    const tip = { x: mount.x + dx * turretRules.barrel, y: mount.y + dy * turretRules.barrel };
    if (pose.warning > 0) disc(tip, 2 + 4 * pose.warning, ink.hot, 0.85 * pose.warning);
    const flash = 1 - pose.sinceFired / turretRules.flashSeconds;
    if (flash > 0) {
      disc(tip, 11 * flash, ink.hot, 0.7 * flash);
      disc(tip, 6 * flash, ink.white, flash);
    }
  });
}
