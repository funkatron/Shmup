// The drone formation strip at the foot of the playfield: one small pictogram per formation, in the
// order X cycles them, with the current one lit. Asked for by Edward on 2026-12-15 (agents/log.md).
import { playfieldHeight, playfieldWidth } from "./resolution";

export const formationNames = ["Ahead", "Free", "Defensive", "Roll", "Spread", "Trailing"] as const;
export type FormationName = (typeof formationNames)[number];

type Point = { x: number; y: number };
export type FormationIcon = {
  /** The fighter, relative to the icon's centre. */
  ship: Point;
  /** The four drones. */
  pips: Point[];
  /** Extra strokes that tell the formations apart: aim ticks, a shield arc, an orbit, a target. */
  marks: Point[][];
};

const row = (y: number, gap: number): Point[] => [-1.5, -0.5, 0.5, 1.5].map((lane) => ({ x: lane * gap, y }));
const tick = (from: Point, dx: number, dy: number): Point[] => [from, { x: from.x + dx, y: from.y + dy }];
const ring = (radius: number, from: number, to: number, steps: number): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const angle = from + ((to - from) * i) / steps;
    return { x: Math.sin(angle) * radius, y: -Math.cos(angle) * radius };
  });
const corners: Point[] = [
  { x: -5, y: -5 },
  { x: 5, y: -5 },
  { x: -5, y: 5 },
  { x: 5, y: 5 },
];

export const deltaRules = {
  /** Sideways distance between neighbouring drones. */
  gap: 14,
  /** How far each rank sits ahead of the one outside it. */
  step: 10,
  /** Distance from the fighter to the rearmost rank. */
  rear: 17,
};

/** The Defensive delta: a wedge ahead of the fighter with its point forward, as offsets from the fighter. */
export function deltaSlots(count: number, rules = deltaRules): Point[] {
  const edge = (count - 1) / 2;
  return Array.from({ length: Math.max(0, count) }, (_, i) => {
    const lane = i - edge;
    return { x: lane * rules.gap, y: -(rules.rear + (edge - Math.abs(lane)) * rules.step) };
  });
}

/** Each formation as the game flies it: where the drones sit around the fighter and how they aim. */
export const formationIcons: Record<FormationName, FormationIcon> = {
  // A row ahead of the nose, firing forward.
  Ahead: { ship: { x: 0, y: 5 }, pips: row(-3, 4), marks: row(-3, 4).map((pip) => tick(pip, 0, -4)) },
  // Drones leave the fighter to sit under an enemy.
  Free: {
    ship: { x: -5, y: 6 },
    pips: row(-1, 3).map((pip) => ({ x: pip.x + 3, y: pip.y })),
    marks: [
      [
        { x: 3, y: -8 },
        { x: 6, y: -5 },
        { x: 3, y: -3 },
        { x: 0, y: -5 },
        { x: 3, y: -8 },
      ],
    ],
  },
  // A delta ahead of the nose that shoots down incoming fire.
  Defensive: {
    ship: { x: 0, y: 6 },
    pips: deltaSlots(4, { gap: 4, step: 4, rear: 5 }).map((slot) => ({ x: slot.x, y: slot.y + 6 })),
    marks: [ring(12, -0.9, 0.9, 6).map((p) => ({ x: p.x, y: p.y + 4 }))],
  },
  // Drones circle the fighter.
  Roll: {
    ship: { x: 0, y: 0 },
    pips: [0, 1, 2, 3].map((i) => ring(7, (i * Math.PI) / 2, (i * Math.PI) / 2, 1)[0]),
    marks: [ring(7, 0.35, Math.PI / 2 - 0.35, 3), ring(7, Math.PI + 0.35, (3 * Math.PI) / 2 - 0.35, 3)],
  },
  // Drones at the four diagonals, firing outward.
  Spread: {
    ship: { x: 0, y: 0 },
    pips: corners,
    marks: corners.map((pip) => tick(pip, Math.sign(pip.x) * 3, Math.sign(pip.y) * 3)),
  },
  // Drones follow the path the fighter has flown.
  Trailing: {
    ship: { x: 0, y: -6 },
    pips: [-1, 2, 5, 8].map((y) => ({ x: 0, y })),
    marks: [],
  },
};

export const formationHud = {
  /** Width and height of one pictogram's box. */
  box: 20,
  gap: 6,
  /** Distance from the foot of the playfield to the centre of the strip. */
  footOffset: 14,
  /** How long the strip stays up after the formation or the drones change. */
  showSeconds: 2,
  /** The fade at the end of that time; skipped with reduced motion. */
  fadeSeconds: 0.3,
};

/** The centre of each formation's pictogram, left to right in cycle order. */
export function formationHudCentres(count: number = formationNames.length): Point[] {
  const pitch = formationHud.box + formationHud.gap;
  const left = (playfieldWidth - (count * pitch - formationHud.gap)) / 2 + formationHud.box / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: left + i * pitch,
    y: playfieldHeight - formationHud.footOffset,
  }));
}

/** How strongly the strip shows with `remaining` seconds left on its timer. */
export function formationHudAlpha(remaining: number, reducedMotion: boolean, rules = formationHud): number {
  if (!(remaining > 0)) return 0;
  return reducedMotion ? 1 : Math.min(1, remaining / rules.fadeSeconds);
}
