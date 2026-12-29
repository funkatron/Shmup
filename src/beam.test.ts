import { expect, it, vi } from "vitest";
vi.mock("phaser", () => ({ default: {} }));
import { hullKeys, prepareTraces } from "./beam";

/** A 2D context that accepts every drawing call. */
function recordingContext() {
  return new Proxy({} as Record<string, unknown>, {
    get: (target, key) => (key in target ? target[key as string] : () => {}),
    set: (target, key, value) => ((target[key as string] = value), true),
  });
}

function prepare() {
  const sizes = new Map<string, [number, number]>();
  const scene = {
    textures: {
      exists: (key: string) => sizes.has(key),
      createCanvas(key: string, w: number, h: number) {
        sizes.set(key, [w, h]);
        return { context: recordingContext(), refresh() {} };
      },
    },
  };
  prepareTraces(scene as unknown as Parameters<typeof prepareTraces>[0]);
  return sizes;
}

it("generates normal and damage flash textures with matching dimensions for durable hulls", () => {
  const sizes = prepare();
  for (const key of [
    "carrier",
    "frigate",
    "raider",
    "warden",
    "warden-cracked",
    "warden-breached",
    "warden-critical",
    "cruise-missile",
  ]) {
    expect(sizes.get(key)).toBeDefined();
    expect(sizes.get(key + "-flash")).toEqual(sizes.get(key));
  }
});

it("draws the redrawn enemies as filled hulls and keeps traced art for everything else", () => {
  prepare();
  for (const key of ["scout", "raider", "carrier", "frigate", "warden", "warden-critical-flash"]) {
    expect(hullKeys.has(key)).toBe(true);
  }
  for (const key of ["fighter", "incoming", "enemy-missile", "canyon"]) expect(hullKeys.has(key)).toBe(false);
});
