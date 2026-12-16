// Flight paths for the enemy behavior tool: the game's paths with every constant as a parameter.
// paths.test.ts checks that the default values reproduce the game's own path functions.
export type P = Record<string, number>;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export const scoutXY = (p: P, age: number) => {
  const right = p.side === 1,
    progress = -16 + (right ? p.rateRight : p.rateLeft) * p.speed * age;
  const arc = p.bend * Math.sin((p.arcs * Math.PI * progress) / 360);
  return { x: right ? 360 - progress : progress, y: p.depth + (right ? 300 - 24 * arc : 211 + 42 * arc), progress };
};
export const frigateXY = (p: P, a: number) => {
  const t = clamp(a * p.speed, 0, p.duration),
    entry = Math.min(1, t / p.transition),
    exit = Math.max(0, (t - (p.duration - p.transition)) / p.transition);
  return { x: 180 + p.sweep * Math.sin((t * p.pace) / 120), y: p.height - 150 * (1 - entry + exit * exit) };
};
