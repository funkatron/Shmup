// The weapon pickup as drawn: a pulsing hexagon in the weapon's colour, a faint ring, and a white
// letter (P for the cannon and its pods, M for missiles, D for drones), or an eight-ray star for a bomb, because the B button is the cannon. The game places and collects it (src/main.ts).

/** The drawing calls the chip needs; a Phaser Graphics object has them. */
export type ChipInk = {
  fillStyle(color: number, alpha: number): unknown;
  lineStyle(width: number, color: number, alpha: number): unknown;
  fillPoints(points: { x: number; y: number }[], close: boolean): unknown;
  strokePoints(points: { x: number; y: number }[], close: boolean): unknown;
  strokeCircle(x: number, y: number, radius: number): unknown;
};
export type ChipKind = "chip-bomb" | "chip-cannon" | "chip-missile" | "chip-double";
type Stroke = readonly (readonly [number, number])[];

/** Each weapon's colour, on its chip and on the arcade display's weapon levels. */
export const chipColors: Record<ChipKind, number> = {
  "chip-missile": 0xffae57,
  "chip-double": 0x67d8ff,
  "chip-cannon": 0xa5ee78,
  "chip-bomb": 0xf4f7ff,
};
/** The bomb's star: out along each ray and back to the centre, so it is one stroke like a letter. */
const starRays = 8;
const starReach = { long: 8, short: 5 };
const star: Stroke = Array.from({ length: starRays }, (_, ray) => {
  const angle = (ray * 2 * Math.PI) / starRays;
  const reach = ray % 2 ? starReach.short : starReach.long;
  return [[0, 0] as const, [reach * Math.sin(angle), -reach * Math.cos(angle)] as const, [0, 0] as const];
}).flat();
/** Each letter as one stroke, in pixels from the chip's centre. */
const chipLetters: Record<ChipKind, Stroke> = {
  "chip-missile": [
    [-5, 6],
    [-5, -6],
    [0, 1],
    [5, -6],
    [5, 6],
  ],
  "chip-double": [
    [-5, 6],
    [-5, -6],
    [2, -6],
    [5, -3],
    [5, 3],
    [2, 6],
    [-5, 6],
  ],
  "chip-cannon": [
    [-5, 6],
    [-5, -6],
    [5, -6],
    [5, 0],
    [-5, 0],
  ],
  "chip-bomb": star,
};
/** The hexagon's radius in pixels, how far it pulses, and how fast, in radians per millisecond. */
const chipRadius = 15;
const chipPulse = 3;
const chipPulseRate = 0.009;
/** The ring sits this far outside the hexagon. */
const ringGap = 4;
const letterColor = 0xffffff;

/** The chip of `kind` (a texture key; any other key draws as cannon) at (`x`, `y`); `now` is the clock in milliseconds. */
export function drawPickupChip(ink: ChipInk, x: number, y: number, kind: string, now: number) {
  const known = (Object.hasOwn(chipColors, kind) ? kind : "chip-cannon") as ChipKind;
  const color = chipColors[known];
  const r = chipRadius + chipPulse * Math.sin(now * chipPulseRate);
  const points = Array.from({ length: 6 }, (_, i) => ({
    x: x + r * Math.sin((i * Math.PI) / 3),
    y: y - r * Math.cos((i * Math.PI) / 3),
  }));
  ink.fillStyle(color, 0.15);
  ink.fillPoints(points, true);
  ink.lineStyle(2, color, 1);
  ink.strokePoints(points, true);
  ink.lineStyle(1, color, 0.35);
  ink.strokeCircle(x, y, r + ringGap);
  ink.lineStyle(2, letterColor, 1);
  ink.strokePoints(
    chipLetters[known].map(([a, b]) => ({ x: x + a, y: y + b })),
    false,
  );
}
