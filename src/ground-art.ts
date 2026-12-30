// How the ground enemies are drawn: flak turrets, tanks, SAM vehicles, gunboats and the armoured train
// (agents/ground-enemies-plan.md). Edward, 2026-12-29: "Let's give those vehicles a little more detail too.
// Give them a nice design pass." Each is a small model in the street's own units, seen by the city's camera:
// x forward along its heading, y to its left, and a height above the ground. Nothing here moves or fires.
import { lift } from "./hit-flash";
import { mixColor } from "./scenery";

type Point = { x: number; y: number };
type Pair = readonly [number, number];
/** Shows a street point on the playfield: `streetView` for the fighter's place, or any other camera. */
export type Project = (x: number, y: number, height: number) => Point;

/** The drawing calls the models need; a Phaser Graphics object has them. */
export type GroundInk = {
  fillStyle(color: number, alpha: number): unknown;
  fillPoints(points: Point[], closeShape: boolean): unknown;
  fillCircle(x: number, y: number, radius: number): unknown;
  lineStyle(width: number, color: number, alpha: number): unknown;
  strokePoints(points: Point[], closeShape: boolean, closePath: boolean): unknown;
  lineBetween(x1: number, y1: number, x2: number, y2: number): unknown;
};

/** Where a model stands and how it is seen. */
export type GroundPose = {
  x: number;
  y: number;
  /** The way it faces, in the street's plane: 0 is right, a quarter turn is toward the pilot. */
  heading: number;
  project: Project;
  /** Playfield pixels to a street unit here, for line widths. */
  scale: number;
  /** Lit up by a hit. */
  hit?: boolean;
  /** Destroyed: burnt dark, with every lamp out. */
  wrecked?: boolean;
  /** Its paint; left out, rust. */
  livery?: Livery;
};
/** A gun's heading in the street's plane, how far it is through its charge from 0 to 1, and its recoil from 0 to 1. */
export type GunPose = { aim: number; charge: number; recoil: number };

const tone = {
  shadow: 0x020305,
  track: 0x17100f,
  dark: 0x26110f,
  side: 0x3b1714,
  plate: 0x6e2a20,
  raised: 0x8f3a29,
  light: 0xb4523a,
  edge: 0xff7a4d,
  seam: 0xc9583a,
  steel: 0xcdbcb4,
  bore: 0x1c1413,
  glass: 0x7fe0e8,
  lamp: 0xffd98a,
  hazard: 0xf2b13c,
  hot: 0xffb24a,
  white: 0xffffff,
  foam: 0x9fd8e8,
} as const;
type Tone = keyof typeof tone;
/**
 * The paint a unit wears: its armour's tones, from darkest to its lit edge. Edward, 2026-12-29: "We should vary
 * colors of the ground vehicles much more. Orange gets boring." Steel, glass, lamps and hazard marks stay as
 * they are on every one.
 */
type Paint = Record<"dark" | "side" | "plate" | "raised" | "light" | "edge" | "seam", number>;
export const liveries = {
  rust: {
    dark: tone.dark,
    side: tone.side,
    plate: tone.plate,
    raised: tone.raised,
    light: tone.light,
    edge: tone.edge,
    seam: tone.seam,
  },
  olive: {
    dark: 0x141a0e,
    side: 0x232d16,
    plate: 0x44562a,
    raised: 0x5a7036,
    light: 0x7a9448,
    edge: 0xb6e36a,
    seam: 0x86a851,
  },
  steel: {
    dark: 0x0f1620,
    side: 0x1a2738,
    plate: 0x30486a,
    raised: 0x3f5f8a,
    light: 0x5a80b0,
    edge: 0x8cc4ff,
    seam: 0x5f8fc4,
  },
  sand: {
    dark: 0x201a0c,
    side: 0x3a2f14,
    plate: 0x6f5a24,
    raised: 0x8f7630,
    light: 0xb3963f,
    edge: 0xffd45c,
    seam: 0xc9a646,
  },
  crimson: {
    dark: 0x240b12,
    side: 0x3d101d,
    plate: 0x721a33,
    raised: 0x962442,
    light: 0xbd3558,
    edge: 0xff5c86,
    seam: 0xcc3f66,
  },
  violet: {
    dark: 0x170f24,
    side: 0x281a3d,
    plate: 0x49306f,
    raised: 0x613f92,
    light: 0x8058b8,
    edge: 0xc08cff,
    seam: 0x9163cf,
  },
  teal: {
    dark: 0x0a1c1c,
    side: 0x113030,
    plate: 0x1f5b58,
    raised: 0x2a7873,
    light: 0x3c9c94,
    edge: 0x5ff0dc,
    seam: 0x3fb5a6,
  },
  slate: {
    dark: 0x15181c,
    side: 0x252a31,
    plate: 0x474f5b,
    raised: 0x5e6877,
    light: 0x7e8a9c,
    edge: 0xd5e2f5,
    seam: 0x8f9db3,
  },
} satisfies Record<string, Paint>;
export type Livery = keyof typeof liveries;

/** The liveries each kind comes in. A train is one colour a car, so its three kinds of car read apart. */
export const kindLiveries = {
  flak: ["steel", "slate", "teal", "violet"],
  tank: ["olive", "sand", "rust", "slate"],
  sam: ["violet", "olive", "steel"],
  gunboat: ["teal", "slate", "crimson", "steel"],
  engine: ["crimson"],
  guns: ["slate"],
  cannon: ["sand"],
} satisfies Record<string, Livery[]>;

/** The livery of the `count`th unit of `kind` to appear: each kind goes through its own in turn. */
export const liveryOf = (kind: keyof typeof kindLiveries, count: number): Livery =>
  kindLiveries[kind][count % kindLiveries[kind].length];

const tones: Record<Tone, number> = tone;
const hitShare = 0.4;
/** What goes out in a wreck, and how far everything else burns toward black. */
const lamps = new Set<Tone>(["glass", "lamp", "hot", "white", "hazard"]);
const wreckShare = 0.68;

const mirror = (points: readonly Pair[]): Pair[] => points.map(([x, y]) => [x, -y]);
const box = (x0: number, x1: number, y0: number, y1: number): Pair[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
const ring = (x: number, y: number, radius: number, sides = 12, turn = 0): Pair[] =>
  Array.from({ length: sides }, (_, i) => {
    const angle = turn + (i / sides) * Math.PI * 2;
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
  });
/** The deck a shape rises from and the one it reaches. */
type Rise = readonly [from: number, to: number];

/** Draws in a model's own frame: x forward, y to the left, turned by its heading and projected at a height. */
class Modeller {
  constructor(
    private readonly ink: GroundInk,
    private readonly pose: GroundPose,
    private readonly turn = pose.heading,
    private readonly origin: Pair = [0, 0],
  ) {}

  /** The same model's frame about `origin`, turned to `heading`: a turret on its hull. */
  mount(x: number, y: number, heading: number) {
    const [mx, my] = this.street([x, y]);
    return new Modeller(this.ink, this.pose, heading, [mx - this.pose.x, my - this.pose.y]);
  }

  private street([x, y]: Pair): Pair {
    const cos = Math.cos(this.turn),
      sin = Math.sin(this.turn);
    return [this.pose.x + this.origin[0] + x * cos + y * sin, this.pose.y + this.origin[1] + x * sin - y * cos];
  }

  at(point: Pair, height: number): Point {
    const [x, y] = this.street(point);
    return this.pose.project(x, y, height);
  }

  /** `name` as it shows now, for what is drawn outside these helpers. */
  shade(name: Tone) {
    return this.color(name);
  }

  private color(name: Tone) {
    const paint: Partial<Record<Tone, number>> = liveries[this.pose.livery ?? "rust"];
    const worn = (tone: Tone) => paint[tone] ?? tones[tone];
    if (this.pose.wrecked) return mixColor(worn(lamps.has(name) ? "dark" : name), tones.shadow, wreckShare);
    return this.pose.hit ? lift(worn(name), hitShare) : worn(name);
  }

  flat(points: readonly Pair[], height: number, fill: Tone, edge?: Tone, width = 0.8, alpha = 1) {
    const shown = points.map((point) => this.at(point, height));
    this.ink.fillStyle(this.color(fill), alpha);
    this.ink.fillPoints(shown, true);
    if (!edge) return;
    this.ink.lineStyle(width * this.pose.scale, this.color(edge), 1);
    this.ink.strokePoints(shown, true, true);
  }

  /** A solid with upright sides. `taper` draws its top in toward its middle, for sloped armour. */
  solid(points: readonly Pair[], [from, to]: Rise, top: Tone, { edge = "edge" as Tone, width = 1, taper = 1 } = {}) {
    const cx = points.reduce((sum, [x]) => sum + x, 0) / points.length;
    const cy = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
    const roof = points.map(([x, y]): Pair => [cx + (x - cx) * taper, cy + (y - cy) * taper]);
    points.forEach((point, i) => {
      const j = (i + 1) % points.length;
      const wall = [this.at(point, from), this.at(points[j], from), this.at(roof[j], to), this.at(roof[i], to)];
      this.ink.fillStyle(this.color("side"), 1);
      this.ink.fillPoints(wall, true);
      this.ink.lineStyle(0.6 * this.pose.scale, this.color("seam"), 0.7);
      this.ink.strokePoints(wall, true, true);
    });
    this.flat(roof, to, top, edge, width);
  }

  line(from: Pair, to: Pair, height: number, color: Tone, width: number, alpha = 1, endHeight = height) {
    const a = this.at(from, height),
      b = this.at(to, endHeight);
    this.ink.lineStyle(width * this.pose.scale, this.color(color), alpha);
    this.ink.lineBetween(a.x, a.y, b.x, b.y);
  }

  dot(point: Pair, height: number, radius: number, color: Tone, alpha = 1) {
    const { x, y } = this.at(point, height);
    this.ink.fillStyle(this.color(color), alpha);
    this.ink.fillCircle(x, y, radius * this.pose.scale);
  }

  /** What it stands on, darkened: the shadow falls away to its right. */
  shadow(points: readonly Pair[], fall = 5) {
    const shown = points.map((point) => {
      const [x, y] = this.street(point);
      return this.pose.project(x + fall, y + fall * 0.6, 0);
    });
    this.ink.fillStyle(tone.shadow, 0.55);
    this.ink.fillPoints(shown, true);
  }

  /** A lamp with its glow. */
  lamp(point: Pair, height: number, radius = 1) {
    this.dot(point, height, radius * 2.6, "lamp", 0.25);
    this.dot(point, height, radius, "lamp");
  }
}

/** One barrel along a mount's heading: sleeve, bore evacuator and muzzle brake, glowing at the tip as it charges. */
function barrel(
  gun: Modeller,
  height: number,
  { y = 0, from, length, width }: { y?: number; from: number; length: number; width: number },
  { charge, recoil }: GunPose,
) {
  const end = from + length - recoil * 5;
  gun.line([from, y], [end, y], height, "bore", width + 1.6);
  gun.line([from, y], [end, y], height, "steel", width);
  gun.line([from, y], [from + length * 0.32, y], height, "seam", width + 1.4);
  gun.line(
    [from + length * 0.55 - recoil * 5, y],
    [from + length * 0.68 - recoil * 5, y],
    height,
    "steel",
    width + 1.3,
  );
  gun.line([end - 3.4, y], [end, y], height, "steel", width + 2);
  gun.line([end - 1.8, y - width / 2 - 0.9], [end - 1.8, y + width / 2 + 0.9], height, "bore", 0.8);
  if (charge > 0) {
    gun.dot([end + 1, y], height, 2 + 3.2 * charge, "hot", 0.4 + 0.4 * charge);
    gun.dot([end + 1, y], height, 0.8 + 1.4 * charge, "white", charge);
  }
}

/** A twin mount: a wedge shield with cheeks, two barrels through it, ammunition boxes and a sight. */
function twinMount(on: Modeller, x: number, y: number, deck: number, gun: GunPose, size = 1) {
  const top = deck + 7 * size;
  on.flat(ring(x, y, 10.5 * size, 14), deck + 0.5, "dark", "seam", 0.8);
  const mount = on.mount(x, y, gun.aim);
  const s = (points: Pair[]) => points.map(([px, py]): Pair => [px * size, py * size]);
  mount.solid(s(box(-9, -1, 8, 12)), [deck + 1, top - 1], "plate", { width: 0.7 });
  mount.solid(s(box(-9, -1, -12, -8)), [deck + 1, top - 1], "plate", { width: 0.7 });
  mount.line([-6 * size, 8 * size], [-6 * size, 12 * size], top - 1, "hazard", 1);
  mount.line([-6 * size, -12 * size], [-6 * size, -8 * size], top - 1, "hazard", 1);
  for (const side of [-1, 1])
    barrel(mount, top - 1.5, { y: side * 3.6 * size, from: 6 * size, length: 21 * size, width: 2.1 * size }, gun);
  mount.solid(
    s([
      [-9, -5],
      [2, -8.5],
      [9, -6.5],
      [9, 6.5],
      [2, 8.5],
      [-9, 5],
    ]),
    [deck + 1, top],
    "raised",
    { width: 1.1, taper: 0.84 },
  );
  mount.line([0, -5.4 * size], [0, 5.4 * size], top, "seam", 0.7);
  mount.flat(s(ring(-3.6, 0, 2.6, 8)), top, "light", "edge", 0.6);
  mount.dot([4.4 * size, 0], top, 1.1 * size, "glass");
}

/** A flak emplacement on a platform of its own that starts at `base`: ringed deck, sandbags, lamps and a dish. */
export function drawFlak(ink: GroundInk, pose: GroundPose, base: number, gun: GunPose, time: number) {
  const m = new Modeller(ink, pose);
  const deck = base + 7;
  m.solid(ring(0, 0, 24, 12, Math.PI / 12), [base, deck], "dark", { width: 1.3, taper: 0.92 });
  // Hazard ticks round the rim, and the bolted ring the mount turns on.
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const along = (radius: number): Pair => [radius * Math.cos(angle), radius * Math.sin(angle)];
    m.line(along(18.6), along(20.8), deck, i % 2 ? "hazard" : "seam", 1.2, i % 2 ? 0.85 : 0.6);
  }
  m.flat(ring(0, 0, 16.5, 16), deck, "side", "seam", 0.7);
  for (const [x, y] of ring(0, 0, 14.6, 8, 0.2)) m.dot([x, y], deck, 0.7, "light");
  // Its fire-control dish turns behind the mount.
  const dish = m.mount(-13.5, -13.5, time * 1.6);
  m.solid(ring(-13.5, -13.5, 3.4, 8), [deck, deck + 5], "plate", { width: 0.6 });
  dish.line([0.5, -5], [0.5, 5], deck + 8, "steel", 1.8);
  dish.line([0.5, 0], [3.4, 0], deck + 8, "steel", 0.7);
  dish.dot([3.4, 0], deck + 8, 0.9, "hot");
  twinMount(m, 0, 0, deck, gun, 1.12);
}

/** Two belts of links running with `roll`, in street units travelled. */
function treads(m: Modeller, length: number, inner: number, outer: number, height: number, roll: number) {
  const pitch = 3.6;
  for (const side of [1, -1]) {
    const belt = side > 0 ? box(-length, length, inner, outer) : mirror(box(-length, length, inner, outer));
    m.solid(belt, [0, height], "track", { width: 0.9 });
    const start = -length + (((-roll % pitch) + pitch) % pitch);
    for (let x = start; x < length; x += pitch)
      m.line([x, side * (inner + 0.7)], [x, side * (outer - 0.7)], height, "seam", 0.9, 0.75);
  }
}

/** A tank: treads, skirts, sloped hull with an engine deck, and a wedge turret with one long gun. */
export function drawTank(ink: GroundInk, pose: GroundPose, gun: GunPose, roll: number) {
  const m = new Modeller(ink, pose);
  m.shadow(box(-23, 23, -16, 16));
  treads(m, 22, 8.5, 15.5, 7, roll);
  const hull: Pair[] = [
    [-20, -9.5],
    [13, -9.5],
    [21, -6],
    [21, 6],
    [13, 9.5],
    [-20, 9.5],
  ];
  m.solid(hull, [4, 10], "plate", { width: 1.2, taper: 0.94 });
  // Glacis seam, engine grille, exhausts with their heat, and headlamps.
  m.line([12, -8.6], [12, 8.6], 10, "seam", 0.8);
  for (const x of [-17, -14.6, -12.2]) m.line([x, -5.6], [x, 5.6], 10, "bore", 1.3);
  for (const y of [-7.4, 7.4]) {
    m.line([-19.5, y], [-15, y], 10, "steel", 1.6);
    m.dot([-20, y], 10, 1.3, "hot", 0.7);
    m.lamp([19.4, y * 0.62], 9, 0.8);
  }
  for (const y of [-12, 12]) m.solid(box(-6, 6, y - 2.2, y + 2.2), [7, 9.5], "raised", { width: 0.6 });
  const turret = m.mount(-1, 0, gun.aim);
  m.flat(ring(-1, 0, 9.6, 14), 10.4, "dark");
  barrel(turret, 14, { from: 9, length: 25, width: 3 }, gun);
  turret.solid(
    [
      [-11, -5],
      [-2, -9.5],
      [7, -7.5],
      [12, -3],
      [12, 3],
      [7, 7.5],
      [-2, 9.5],
      [-11, 5],
    ],
    [11, 17],
    "raised",
    { width: 1.2, taper: 0.82 },
  );
  // Stowage behind, a commander's hatch, a sight, and an aerial.
  turret.solid(box(-14.5, -10, -4.6, 4.6), [12, 15.5], "dark", { width: 0.7 });
  turret.line([-12.2, -4.2], [-12.2, 4.2], 15.5, "seam", 0.6);
  turret.flat(ring(-3, 3, 2.7, 8), 17, "light", "edge", 0.6);
  turret.line([-3, 1.4], [-3, 4.6], 17, "side", 0.7);
  turret.flat(box(3, 6, -4.4, -1.8), 17, "glass", "edge", 0.4);
  turret.line([-8, -3.6], [-14, -7], 17, "steel", 0.5, 0.9, 27);
}

/** What a SAM vehicle shows: its rack from 0 stowed to 1 raised, and which of its four tubes are spent. */
export type SamPose = { rack: number; spent: number; roll: number; time: number };

/** A SAM vehicle: an eight-wheeled carrier with a cab, a search radar and a rack of four canisters that lifts. */
export function drawSam(ink: GroundInk, pose: GroundPose, { rack, spent, roll, time }: SamPose) {
  const m = new Modeller(ink, pose);
  m.shadow(box(-29, 29, -13, 13));
  // Its stabilisers swing out and plant themselves while the rack is up.
  if (rack > 0)
    for (const x of [-22, 5])
      for (const side of [-1, 1]) {
        const reach = 11 + 8 * rack;
        m.line([x, side * 9], [x, side * reach], 4, "steel", 1.8);
        m.flat(ring(x, side * reach, 2.7, 8), 0.5, "raised", "edge", 0.7);
      }
  for (const x of [-23, -13.5, 8, 18])
    for (const side of [-1, 1]) {
      m.solid(box(x - 4, x + 4, side > 0 ? 9 : -13, side > 0 ? 13 : -9), [0, 6], "track", { width: 0.7 });
      const spoke = Math.sin(roll * 0.5 + x);
      m.line([x + spoke * 2.6, side * 9.6], [x + spoke * 2.6, side * 12.6], 6, "seam", 0.9);
    }
  m.solid(box(-28, 14, -9.5, 9.5), [3, 8], "dark", { width: 1.1 });
  for (const x of [-26, 11.5]) m.line([x, -8.6], [x, 8.6], 8, "hazard", 1.1, 0.9);
  // The cab: a split windscreen, a roof hatch, a light bar and headlamps.
  const cab: Pair[] = [
    [14.5, -9.5],
    [25, -9.5],
    [30, -6.5],
    [30, 6.5],
    [25, 9.5],
    [14.5, 9.5],
  ];
  m.solid(cab, [3, 13], "plate", { width: 1.2, taper: 0.88 });
  for (const side of [-1, 1]) {
    const pane = box(23.2, 26.2, 0.8, 6.8);
    m.flat(side > 0 ? pane : mirror(pane), 13, "glass", "bore", 0.6, 0.85);
    m.lamp([29.4, side * 5], 7, 0.9);
  }
  m.flat(box(16.5, 20.5, -2.4, 2.4), 13, "raised", "seam", 0.6);
  m.line([21.8, -5.5], [21.8, 5.5], 13.5, "hazard", 1.3);
  // The radar turns behind the cab.
  m.solid(ring(10.2, 0, 3.2, 8), [8, 12], "plate", { width: 0.7 });
  const radar = m.mount(10.2, 0, time * 2.4);
  radar.line([0, -6.5], [0, 6.5], 16, "steel", 2.2);
  radar.line([0.4, -5.6], [0.4, 5.6], 16.4, "seam", 0.7);
  // The rack: four canisters lying along the bed. It lifts at the front, and the caps open.
  const back = 9;
  const front = 9 + 16 * rack;
  const x0 = -27 + 3 * rack;
  const x1 = 6 - 9 * rack;
  m.line([-9, 0], [x1 - 3, 0], 8, "steel", 2.4, rack > 0 ? 1 : 0, front - 2);
  [-6.6, -2.2, 2.2, 6.6].forEach((y, tube) => {
    const half = 1.9;
    const face = (x: number, dy: number, height: number) => m.at([x, y + dy], height);
    const shell = [
      face(x0, -half, back + 4),
      face(x0, half, back + 4),
      face(x1, half, front + 4),
      face(x1, -half, front + 4),
    ];
    ink.fillStyle(m.shade("raised"), 1);
    ink.fillPoints(shell, true);
    ink.lineStyle(0.9 * pose.scale, m.shade("edge"), 1);
    ink.strokePoints(shell, true, true);
    const along = (share: number): [Pair, number] => [[x0 + (x1 - x0) * share, y], back + 4 + (front - back) * share];
    for (const share of [0.28, 0.72]) {
      const [[x], height] = along(share);
      m.line([x, y - half], [x, y + half], height, "hazard", 1.2);
    }
    const open = rack > 0.6;
    const mouth = m.at([x1 + 0.6, y], front + 4);
    ink.fillStyle(m.shade(open ? "bore" : "light"), 1);
    ink.fillCircle(mouth.x, mouth.y, 2 * pose.scale);
    ink.lineStyle(0.7 * pose.scale, m.shade(open ? "hot" : "edge"), 1);
    ink.strokePoints(
      ring(0, 0, 2, 10).map(([dx, dy]) => ({ x: mouth.x + dx * pose.scale, y: mouth.y + dy * pose.scale })),
      true,
      true,
    );
    if (open && tube >= spent) m.dot([x1 + 0.6, y], front + 4, 1.1, "hot");
  });
}

/** A gunboat: raked bow, planked deck, twin guns forward, a bridge with a turning radar, and its wake. */
export function drawGunboat(ink: GroundInk, pose: GroundPose, gun: GunPose, time: number) {
  const m = new Modeller(ink, pose);
  // The wake fans out astern, with foam at the bow.
  for (const side of [-1, 1]) {
    m.line([-30, side * 8], [-74, side * 27], 0, "foam", 1.4, 0.5);
    m.line([-32, side * 4], [-60, side * 10], 0, "foam", 1, 0.35);
    m.line([33, side * 2], [12, side * 17], 0, "foam", 1.6, 0.65);
  }
  for (let i = 0; i < 4; i++) {
    const back = -36 - ((time * 22 + i * 10) % 40);
    m.line([back, -3 - i], [back, 3 + i], 0, "foam", 0.9, 0.35);
  }
  const hull: Pair[] = [
    [-30, -9],
    [-26, -11],
    [10, -11.5],
    [24, -7.5],
    [35, 0],
    [24, 7.5],
    [10, 11.5],
    [-26, 11],
    [-30, 9],
  ];
  m.solid(hull, [0, 7], "dark", { width: 1.4 });
  const deck = hull.map(([x, y]): Pair => [x * 0.9 - 0.4, y * 0.78]);
  m.flat(deck, 7, "side", "seam", 0.7);
  for (const y of [-4.4, 0, 4.4]) m.line([-24, y], [y ? 20 : 27, y], 7, "seam", 0.5, 0.4);
  m.line([24, -3], [29.5, 0], 7.5, "hazard", 1.2);
  m.line([24, 3], [29.5, 0], 7.5, "hazard", 1.2);
  // Astern: engine hatches and a pair of drums.
  for (const side of [-1, 1]) {
    m.solid(box(-27, -20, side > 0 ? 1.6 : -6.4, side > 0 ? 6.4 : -1.6), [7, 9], "plate", { width: 0.6 });
    m.line([-23.5, side * 2.2], [-23.5, side * 5.8], 9, "bore", 1);
  }
  // The bridge steps up twice, with windows forward.
  m.solid(box(-17, -1, -7, 7), [7, 13], "plate", { width: 1.1, taper: 0.94 });
  m.solid(box(-13, -3, -5, 5), [13, 18], "raised", { width: 1, taper: 0.9 });
  for (const y of [-3, 0, 3]) m.line([-3.4, y - 1.1], [-3.4, y + 1.1], 17.4, "glass", 1.6);
  m.line([-11, 0], [-11, 0], 18, "steel", 1.2, 1, 27);
  const radar = m.mount(-11, 0, time * 2);
  radar.line([0, -5.5], [0, 5.5], 27, "steel", 1.9);
  m.lamp([-15.5, 5.6], 13, 0.7);
  m.lamp([-15.5, -5.6], 13, 0.7);
  twinMount(m, 10.5, 0, 7.5, gun, 0.86);
}

export type TrainCar = "engine" | "guns" | "cannon";
/** How far apart the train's cars are, from middle to middle. */
export const trainCarSpacing = 58;

/** One car of the armoured train. The engine leads, at the end nearest the pilot. */
export function drawTrainCar(ink: GroundInk, pose: GroundPose, car: TrainCar, gun: GunPose, time: number) {
  const m = new Modeller(ink, pose);
  const engine = car === "engine";
  m.shadow(box(-27, 27, -14, 14));
  // The coupling behind, and bogies under the skirts.
  m.line([-33, 0], [-26, 0], 4, "steel", 2.6);
  for (const x of [-17, 15])
    for (const side of [-1, 1]) m.line([x - 6, side * 13], [x + 6, side * 13], 2, "track", 3.4);
  const body: Pair[] = engine
    ? [
        [-26, -12],
        [14, -12],
        [25, -8],
        [31, -2.5],
        [31, 2.5],
        [25, 8],
        [14, 12],
        [-26, 12],
      ]
    : [
        [-26, -10],
        [-24, -12],
        [24, -12],
        [26, -10],
        [26, 10],
        [24, 12],
        [-24, 12],
        [-26, 10],
      ];
  const roof = engine ? 14 : 11;
  m.solid(body, [2, roof], engine ? "plate" : "dark", { width: 1.4, taper: engine ? 0.9 : 0.95 });
  // Riveted plates along both edges.
  for (const side of [-1, 1])
    for (let x = -21; x <= (engine ? 10 : 21); x += 7) m.dot([x, side * (engine ? 9 : 10)], roof, 0.6, "light");
  if (engine) {
    // Vents, two hot stacks, a cab with its windows, a plough and the headlamp.
    m.solid(box(-22, -5, -6.5, 6.5), [roof, roof + 3], "side", { width: 0.8 });
    for (let x = -20; x <= -7; x += 3.2) m.line([x, -5.2], [x, 5.2], roof + 3, "seam", 1.1);
    for (const y of [-3.4, 3.4]) {
      m.flat(ring(-1, y, 2.4, 10), roof + 1, "bore", "edge", 0.8);
      m.dot([-1, y], roof + 1, 1.3 + 0.3 * Math.sin(time * 21 + y), "hot", 0.9);
    }
    m.solid(box(4, 14, -8, 8), [roof, roof + 5], "raised", { width: 1.1, taper: 0.9 });
    for (const y of [-4.6, 0, 4.6]) m.line([12.8, y - 1.7], [12.8, y + 1.7], roof + 5, "glass", 1.8);
    m.line([17, -8], [26, -1.5], roof - 1, "hazard", 1.5);
    m.line([17, 8], [26, 1.5], roof - 1, "hazard", 1.5);
    m.lamp([28, 0], roof - 2, 1.7);
    return;
  }
  for (const x of [-22.5, 22.5]) m.line([x, -9], [x, 9], roof, "hazard", 1.3, 0.9);
  if (car === "guns") {
    m.solid(box(-20, -13, -6, 6), [roof, roof + 3], "plate", { width: 0.7 });
    m.line([-16.5, -5], [-16.5, 5], roof + 3, "seam", 0.8);
    twinMount(m, 3, 0, roof, gun, 1.08);
    return;
  }
  // The cannon: a barbette as wide as the car, a slab turret and one great barrel.
  m.solid(ring(0, 0, 12.5, 14), [roof, roof + 3], "side", { width: 0.9 });
  for (const [x, y] of ring(0, 0, 10.8, 10, 0.3)) m.dot([x, y], roof + 3, 0.7, "light");
  const turret = m.mount(0, 0, gun.aim);
  barrel(turret, roof + 7, { from: 8, length: 34, width: 4.6 }, gun);
  turret.solid(
    [
      [-12, -7],
      [-3, -11],
      [10, -9],
      [13, -4],
      [13, 4],
      [10, 9],
      [-3, 11],
      [-12, 7],
    ],
    [roof + 3, roof + 11],
    "raised",
    { width: 1.3, taper: 0.84 },
  );
  turret.line([1, -8.4], [1, 8.4], roof + 11, "seam", 0.8);
  turret.flat(ring(-5.5, 0, 3.1, 8), roof + 11, "light", "edge", 0.7);
  for (const y of [-5, 5]) turret.dot([6, y], roof + 11, 1.1, "glass");
}
