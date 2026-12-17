// Steering: which way the fighter is asked to fly, from the controller, the keyboard, the touch steer
// pad and a drag on the playfield, and how far that moves it. The game reads the sources each frame
// (src/main.ts); the demo flight steers itself there.

/** A direction to fly in. From a button, key or pad each part is -1, 0 or 1; a drag can ask for more. */
export type Direction = { x: number; y: number };

/** Logical pixels per second at full deflection. */
export const flightSpeed = 210;
/** The d-pad's buttons in the standard gamepad layout. */
const dpad = { up: 12, down: 13, left: 14, right: 15 } as const;
/** A stick pushed less than this far counts as centred. */
const stickDeadZone = 0.3;
const eighthTurn = Math.PI / 4;
/** The middle of the steer pad, as a share of its width, where a finger does not steer. */
const touchDeadShare = 0.12;
const still: Direction = { x: 0, y: 0 };

/** The nearest of the eight compass directions to (`dx`, `dy`). */
export function eightWay(dx: number, dy: number): Direction {
  const angle = Math.round(Math.atan2(dy, dx) / eighthTurn) * eighthTurn;
  return { x: Math.round(Math.cos(angle)), y: Math.round(Math.sin(angle)) };
}

/** The parts of a controller that steering reads; a browser Gamepad has them. */
export type PadInput = { buttons: readonly { pressed: boolean }[]; axes: readonly number[] };

/** The controller's direction: the d-pad, or else the left stick snapped to eight ways once it leaves its dead zone. */
export function padDirection(pad: PadInput | null | undefined): Direction {
  const held = (index: number) => Number(pad?.buttons[index]?.pressed ?? false);
  const x = held(dpad.right) - held(dpad.left);
  const y = held(dpad.down) - held(dpad.up);
  if (x || y) return { x, y };
  const stickX = pad?.axes[0] ?? 0;
  const stickY = pad?.axes[1] ?? 0;
  return Math.hypot(stickX, stickY) >= stickDeadZone ? eightWay(stickX, stickY) : { x, y };
}

/**
 * The direction asked for when several sources are in use: held keys override the controller, the touch
 * steer pad overrides keys, and a drag on the playfield overrides everything while it lasts, even held still.
 */
export function steerDirection(sources: { pad: Direction; keys: Direction; touch: Direction; drag?: Direction }) {
  let { x, y } = sources.pad;
  if (sources.keys.x || sources.keys.y) ({ x, y } = sources.keys);
  if (sources.touch.x || sources.touch.y) ({ x, y } = sources.touch);
  if (sources.drag) ({ x, y } = sources.drag);
  return { x, y };
}

/**
 * Where a fighter at `at` ends up after flying toward `direction` for `seconds`, kept inside `limits`.
 * A direction shorter than 1 flies slower; a longer one is no faster. Undefined when it is not asked to move.
 */
export function moveShip(
  at: Direction,
  direction: Direction,
  seconds: number,
  limits: { left: number; right: number; top: number; bottom: number },
) {
  const length = Math.hypot(direction.x, direction.y);
  if (!length) return undefined;
  const distance = flightSpeed * seconds * Math.min(1, length);
  return {
    x: Math.max(limits.left, Math.min(limits.right, at.x + (distance * direction.x) / length)),
    y: Math.max(limits.top, Math.min(limits.bottom, at.y + (distance * direction.y) / length)),
  };
}

/** Where the touch steer pad is pushed by a finger (`dx`, `dy`) from its centre: still near the centre, else eight ways. */
export const touchDirection = (dx: number, dy: number, padWidth: number) =>
  Math.hypot(dx, dy) > padWidth * touchDeadShare ? eightWay(dx, dy) : still;
