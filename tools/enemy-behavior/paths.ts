// Small helpers for the enemy behavior tool. Every enemy's path now comes from the game's own modules.
export type P = Record<string, number>;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
