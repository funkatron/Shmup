import { describe, expect, it } from "vitest";
import { flyPilot, newPilot, pilotRules, type PilotView } from "./attract-pilot";
import { moveShip, type Direction } from "./steering";

const step = 1 / 60;
const limits = { left: 26, right: 334, top: 28, bottom: 454 };
const ship = { x: 180, y: pilotRules.stroke.y };
const empty: PilotView = { ship, limits, enemies: [], shots: [], chips: [], bombs: 0, safe: false };
const view = (seen: Partial<PilotView>): PilotView => ({ ...empty, ...seen });
const enemyAt = (x: number, y: number) => ({ x, y, halfWidth: 12, solid: true });
/** Faster than the ship, and in these tests too near for it to cross in front. */
const fallingAt = (x: number, y: number) => ({ x, y, vx: 0, vy: 300 });
const steerFor = (seen: Partial<PilotView>): Direction => flyPilot(newPilot(), view(seen), step).steer;

/** Flies for `seconds` with the shots falling, and returns where the ship went. */
function fly(seen: PilotView, seconds: number) {
  const pilot = newPilot();
  const shots = seen.shots.map((shot) => ({ ...shot }));
  const path = [{ ...seen.ship }];
  for (let i = 0; i < seconds / step; i++) {
    const at = path[path.length - 1];
    const { steer } = flyPilot(pilot, { ...seen, ship: at, shots }, step);
    path.push(moveShip(at, steer, step, limits) ?? at);
    for (const shot of shots) {
      shot.x += shot.vx * step;
      shot.y += shot.vy * step;
    }
  }
  return path;
}

describe("the demo's pilot, dodging", () => {
  it("leaves the column of a shot falling on the ship", () => {
    const end = fly(view({ shots: [fallingAt(ship.x, ship.y - 90)] }), 0.5).at(-1)!;
    expect(Math.hypot(end.x - ship.x, end.y - ship.y)).toBeGreaterThan(pilotRules.danger.reach / 2);
  });

  it("goes for the gap between two shots, rather than to either", () => {
    // Near the side, so that the gap is the only way out of the first shot's column.
    const beside = { x: limits.left + 16, y: ship.y };
    const shots = [fallingAt(beside.x - 6, ship.y - 60), fallingAt(beside.x + 74, ship.y - 60)];
    const gap = beside.x + 34;
    // As the shots come level with the ship.
    const { x } = fly(view({ ship: beside, shots }), 0.2).at(-1)!;
    expect(Math.abs(x - gap)).toBeLessThan(Math.min(...shots.map((shot) => Math.abs(x - shot.x))));
  });

  it("ignores a shot in the safe time", () => {
    const shots = [fallingAt(ship.x, ship.y - 40)];
    // In the way of the stroke it would fly.
    const inTheWay = [fallingAt(ship.x + 20, ship.y - 15), fallingAt(ship.x + 45, ship.y - 15), ...shots];
    expect(steerFor({ shots: inTheWay })).not.toEqual(steerFor({}));
    expect(steerFor({ shots: inTheWay, safe: true })).toEqual(steerFor({}));
  });

  it("keeps clear of a hull that costs a hit, and not of one that does not", () => {
    const beside = enemyAt(ship.x + 14, ship.y + 4);
    expect(steerFor({ enemies: [beside] }).x).toBeLessThan(0);
    expect(steerFor({ enemies: [{ ...beside, solid: false }] })).toEqual(steerFor({}));
  });
});

describe("the demo's pilot, attacking and collecting", () => {
  it("steers toward an enemy to one side", () => {
    expect(steerFor({ enemies: [enemyAt(80, 100)] }).x).toBe(-1);
    expect(steerFor({ enemies: [enemyAt(280, 100)] }).x).toBe(1);
  });

  it("goes for the lowest of several enemies, and for none below it", () => {
    const enemies = [enemyAt(80, 60), enemyAt(280, 200), enemyAt(80, 120), enemyAt(80, 440)];
    expect(steerFor({ enemies }).x).toBe(1);
  });

  it("stays with one of two enemies that change places as the lowest", () => {
    const pilot = newPilot();
    const aims = Array.from({ length: 60 }, (_, i) => {
      const bob = i % 2 ? 1 : -1;
      flyPilot(pilot, view({ enemies: [enemyAt(60, 100 + bob), enemyAt(300, 100 - bob)] }), step);
      return pilot.target?.x;
    });
    expect(new Set(aims).size).toBe(1);
  });

  it("steers for a chip, unless there is danger on its side", () => {
    const chips = [{ x: ship.x + 50, y: ship.y }];
    expect(steerFor({ chips }).x).toBe(1);
    const shots = [20, 45, 70].map((dx) => fallingAt(ship.x + dx, ship.y - 25));
    expect(steerFor({ chips, shots }).x).toBeLessThanOrEqual(0);
  });

  it("holds the cannon while there is an enemy in view", () => {
    expect(flyPilot(newPilot(), empty, step).cannon).toBe(false);
    expect(flyPilot(newPilot(), view({ enemies: [enemyAt(80, 100)] }), step).cannon).toBe(true);
  });
});

describe("the demo's pilot, always", () => {
  it("stops steering at a limit it has reached", () => {
    const atLeft = { ...newPilot(), heading: { x: -1, y: 0 } };
    expect(flyPilot(atLeft, view({ ship: { x: limits.left, y: ship.y } }), step).steer.x).toBeGreaterThanOrEqual(0);
    const atFoot = { ...newPilot(), heading: { x: 0, y: 1 } };
    expect(flyPilot(atFoot, view({ ship: { x: ship.x, y: limits.bottom } }), step).steer.y).toBeLessThanOrEqual(0);
  });

  // Edward, 2027-01-02: "when I play, I'm constantly moving. I notice that the fighter tends to sit still often."
  const quiet = [
    ["with nothing in view", []],
    ["under an enemy that holds still", [enemyAt(120, 100)]],
    ["under an enemy by the side", [enemyAt(30, 100)]],
  ] as const;
  it.each(quiet)("keeps moving %s", (_, enemies) => {
    const path = fly(view({ enemies }), 12);
    const moved = path.slice(1).map(({ x, y }, i) => Math.hypot(x - path[i].x, y - path[i].y));
    const rests = moved.filter((distance) => distance < 1).length;
    expect(rests / moved.length).toBeLessThan(0.03);
  });

  it.each(quiet)("flies strokes and does not tremble %s", (_, enemies) => {
    const path = fly(view({ enemies }), 12);
    const across = path.slice(1).map(({ x }, i) => Math.sign(x - path[i].x));
    const ways = across.filter((way) => way !== 0);
    const turns = ways.filter((way, i) => i > 0 && way !== ways[i - 1]).length;
    expect(turns / 12).toBeGreaterThan(0.5);
    expect(turns / 12).toBeLessThan(3);
  });

  it("stays about the enemy it is under", () => {
    const target = enemyAt(250, 100);
    const settled = fly(view({ enemies: [target] }), 12).slice(60);
    const mean = settled.reduce((sum, { x }) => sum + x, 0) / settled.length;
    expect(Math.abs(mean - target.x)).toBeLessThan(25);
  });

  it("gives the same order for the same state and view", () => {
    const seen = view({ shots: [fallingAt(170, 300)], enemies: [enemyAt(90, 60)], chips: [{ x: 200, y: 400 }] });
    expect(flyPilot(newPilot(), seen, step)).toEqual(flyPilot(newPilot(), seen, step));
  });
});

describe("the demo's pilot, with its drones and bombs", () => {
  /** The seconds at which `pressed` is ordered over `seconds` of the same view. */
  const ordered = (pressed: "formation" | "bomb", seen: PilotView, seconds: number) => {
    const pilot = newPilot();
    return Array.from({ length: Math.round(seconds / step) }, (_, i) => i * step).filter(
      () => flyPilot(pilot, seen, step)[pressed],
    );
  };
  const crowd = [-30, 10, 30].map((dx) => fallingAt(ship.x + dx, ship.y - 60));

  it("changes formation every 9 s", () => {
    const times = ordered("formation", empty, 28);
    expect(times).toHaveLength(3);
    times.forEach((time, i) => expect(time).toBeCloseTo(9 * (i + 1), 1));
  });

  it("bombs three shots close by, and not two", () => {
    expect(ordered("bomb", view({ shots: crowd, bombs: 2 }), step)).toHaveLength(1);
    expect(ordered("bomb", view({ shots: crowd.slice(1), bombs: 2 }), step)).toHaveLength(0);
  });

  it("bombs nothing with no bomb held, and never twice in 15 s", () => {
    expect(ordered("bomb", view({ shots: crowd }), 20)).toHaveLength(0);
    const times = ordered("bomb", view({ shots: crowd, bombs: 3 }), 20);
    expect(times).toHaveLength(2);
    expect(times[1] - times[0]).toBeGreaterThanOrEqual(15 - step);
  });
});
