// The frigate enters, patrols, and retreats above the playfield in 12 seconds.
export const frigateDuration = 12;
export const frigateTransition = 1.2;

export function frigatePosition(age: number, mirrored: boolean) {
  const t = Math.max(0, Math.min(frigateDuration, age));
  const x = 180 + 120 * Math.sin((t * 70) / 120);
  const entry = Math.min(1, t / frigateTransition);
  const exit = Math.max(0, (t - (frigateDuration - frigateTransition)) / frigateTransition);
  return { x: mirrored ? 360 - x : x, y: 95 - 150 * (1 - entry + exit * exit) };
}
