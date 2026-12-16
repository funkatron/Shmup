// Flight paths for the enemy behavior tool: the game's paths with every constant as a parameter.
export type P = Record<string, number>;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export const scoutXY = (p: P, age: number) => {
  const right = p.side === 1,
    progress = -16 + (right ? p.rateRight : p.rateLeft) * p.speed * age;
  const arc = p.bend * Math.sin((p.arcs * Math.PI * progress) / 360);
  return { x: right ? 360 - progress : progress, y: p.depth + (right ? 300 - 24 * arc : 211 + 42 * arc), progress };
};
