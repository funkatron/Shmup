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
export const raiderXY = (p: P, a: number) => {
  const age = a * p.speed,
    phase = age * p.pace,
    x = 180 + p.sweep * Math.sin(phase * 0.75);
  const retreat = clamp((age - (p.duration - 1.2)) / 1.2, 0, 1);
  const y = p.top + p.dive * (0.5 - 0.5 * Math.cos(phase * 0.9)) - 140 * (1 - Math.min(1, age / 0.65));
  return { x, y: y + (-55 - y) * retreat * retreat };
};
export const frigateXY = (p: P, a: number) => {
  const t = clamp(a * p.speed, 0, p.duration),
    entry = Math.min(1, t / p.transition),
    exit = Math.max(0, (t - (p.duration - p.transition)) / p.transition);
  return { x: 180 + p.sweep * Math.sin((t * p.pace) / 120), y: p.height - 150 * (1 - entry + exit * exit) };
};
export const strikerXY = (p: P, a: number, lane: number) => {
  const age = a * p.speed,
    progress = age * p.pace,
    entry = Math.min(1, progress / 1.1),
    q = Math.max(0, progress - 1.1);
  const exit = clamp((age - (p.duration - 0.7)) / 0.7, 0, 1);
  const x = 180 + lane * p.lane + p.weave * Math.sin(q * p.weaveRate + lane * 0.8);
  return {
    x: x + (390 - x) * exit,
    y: p.height - Math.abs(lane) * p.vee - 190 * (1 - entry) + q * p.descent,
    entry,
    exit,
  };
};
// The game counts its first stalker wave as wave 1 and mirrors the formation on each wave after it.
export const firstStalkerWave = 1;
export const stalkerXY = (p: P, a: number, i: number, wave = firstStalkerWave) => {
  const age = a * p.speed,
    z = Math.min(1, age / p.approach) ** 2,
    side = (i + wave) % 2 ? 1 : -1,
    q = Math.max(0, age - p.approach);
  const exit = Math.max(0, (age - (p.duration - 0.65)) / 0.65);
  return {
    x: 180 + side * (15 + p.spread * z) + p.weave * Math.sin(q * 2) + side * exit * 200,
    y: 70 + i * p.stack + 55 * z + 12 * Math.sin(q * 3),
    z,
    exit,
    side,
    age,
  };
};
