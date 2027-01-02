// The pilot that flies attract mode's demo (M3, piece 13; Edward, 2027-01-01: a "self-playing pilot" that aims,
// dodges and uses missiles, drones and bombs in the real game). Each step it scores the eight headings and staying
// still, and steers by the best. Missiles need no order: they fire by themselves at what the radar locks, so
// aiming is what fires them. Plain functions, with no Phaser, page, clock or chance: the same state and view
// always give the same order.
import { eightWay, moveShip, type Direction } from "./steering";

type Point = { x: number; y: number };

export type PilotView = {
  ship: Point;
  limits: { left: number; right: number; top: number; bottom: number };
  /** `solid` when touching its hull costs a hit. */
  enemies: readonly (Point & { halfWidth: number; solid: boolean })[];
  shots: readonly (Point & { vx: number; vy: number })[];
  chips: readonly Point[];
  bombs: number;
  /** The safe time after a hit or a lost ship. */
  safe: boolean;
};
export type PilotState = { heading: Direction; sinceFormation: number; sinceBomb: number };
export type PilotOrder = { steer: Direction; cannon: boolean; formation: boolean; bomb: boolean };

/** How the pilot flies. Distances are in playfield pixels and times in seconds. */
export const pilotRules = {
  /** What comes within `reach` of the ship over the next `seconds`, looked at every `every`. */
  danger: { weight: 10, reach: 26, seconds: 0.6, every: 0.05 },
  /** Across to the lowest enemy above the ship. */
  aim: { weight: 2 },
  /** To the nearest chip below `from`, as a share of the way down the playfield's limits. */
  chip: { weight: 3, from: 1 / 3 },
  /** Where it waits: this far down, and this far inside the limits at the sides. */
  station: { weight: 1, y: 380, side: 40 },
  /** Against any heading but the last one, so the ship does not tremble. */
  steadiness: { weight: 1.5 },
  /** Aim, chips and station are judged by where the ship would be this soon, and weighed for every `per` pixels. */
  goal: { seconds: 0.15, per: 40 },
  formationSeconds: 9,
  /** A bomb is for this many shots this close, and no sooner than `rest` after the last. */
  bomb: { shots: 3, reach: 130, rest: 15 },
};

const still: Direction = { x: 0, y: 0 };
const headings: readonly Direction[] = [
  still,
  ...Array.from({ length: 8 }, (_, i) => eightWay(Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4))),
];

export const newPilot = (): PilotState => ({ heading: still, sinceFormation: 0, sinceBomb: pilotRules.bomb.rest });

const sameHeading = (a: Direction, b: Direction) => a.x === b.x && a.y === b.y;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Whether the heading pushes against a limit the ship is already at. */
const leaves = ({ x, y }: Direction, { ship, limits }: PilotView) =>
  (x < 0 && ship.x <= limits.left) ||
  (x > 0 && ship.x >= limits.right) ||
  (y < 0 && ship.y <= limits.top) ||
  (y > 0 && ship.y >= limits.bottom);

/**
 * The danger of a heading: how near every shot and hull comes at each moment ahead, added up. Adding rather than
 * taking the nearest makes it worth leaving something the ship is already close to.
 */
function dangerOf(heading: Direction, { ship, limits, shots, enemies }: PilotView) {
  const { reach, seconds, every } = pilotRules.danger;
  const closeness = (gap: number) => Math.max(0, 1 - Math.max(0, gap) / reach);
  let danger = 0;
  for (let i = 1; i <= Math.round(seconds / every); i++) {
    const time = i * every;
    const at = moveShip(ship, heading, time, limits) ?? ship;
    for (const { x, y, vx, vy } of shots) danger += closeness(Math.hypot(at.x - x - vx * time, at.y - y - vy * time));
    for (const hull of enemies) if (hull.solid) danger += closeness(distance(at, hull) - hull.halfWidth);
  }
  return danger;
}

/** What the pilot goes after in this view: the enemy to get under and the chip to fetch. */
function goalsIn({ ship, limits, enemies, chips }: PilotView) {
  const target = enemies
    .filter(({ y }) => y < ship.y)
    .reduce<Point | undefined>((lowest, enemy) => (lowest && lowest.y >= enemy.y ? lowest : enemy), undefined);
  const chipsFrom = limits.top + (limits.bottom - limits.top) * pilotRules.chip.from;
  const chip = chips
    .filter(({ y }) => y >= chipsFrom)
    .reduce<Point | undefined>(
      (nearest, other) => (nearest && distance(ship, nearest) <= distance(ship, other) ? nearest : other),
      undefined,
    );
  return { target, chip };
}

/** How far a heading leaves the ship from what it is after, each distance by its weight. */
function farFromGoals(heading: Direction, view: PilotView, { target, chip }: ReturnType<typeof goalsIn>) {
  const { aim, chip: chips, station, goal } = pilotRules;
  const { limits } = view;
  const at = moveShip(view.ship, heading, goal.seconds, limits) ?? view.ship;
  const pastSide = Math.max(0, limits.left + station.side - at.x, at.x - (limits.right - station.side));
  const far =
    (target ? aim.weight * Math.abs(at.x - target.x) : 0) +
    (chip ? chips.weight * distance(at, chip) : 0) +
    station.weight * (Math.abs(at.y - station.y) + pastSide);
  return far / goal.per;
}

/** The best of the headings that stay within the limits. The first of equals, staying still before any. */
function bestHeading(state: PilotState, view: PilotView) {
  const goals = goalsIn(view);
  let best = still;
  let least = Infinity;
  for (const heading of headings) {
    if (leaves(heading, view)) continue;
    const cost =
      (view.safe ? 0 : pilotRules.danger.weight * dangerOf(heading, view)) +
      farFromGoals(heading, view, goals) +
      (sameHeading(heading, state.heading) ? 0 : pilotRules.steadiness.weight);
    if (cost >= least) continue;
    best = heading;
    least = cost;
  }
  return best;
}

/** What the pilot does for the next `seconds`. Moves `state` on. */
export function flyPilot(state: PilotState, view: PilotView, seconds: number): PilotOrder {
  state.heading = bestHeading(state, view);
  state.sinceFormation += seconds;
  const formation = state.sinceFormation >= pilotRules.formationSeconds;
  if (formation) state.sinceFormation = 0;
  state.sinceBomb += seconds;
  const { shots, reach, rest } = pilotRules.bomb;
  const close = view.shots.filter((shot) => distance(shot, view.ship) <= reach).length;
  const bomb = view.bombs > 0 && close >= shots && state.sinceBomb >= rest;
  if (bomb) state.sinceBomb = 0;
  return { steer: state.heading, cannon: view.enemies.length > 0, formation, bomb };
}
