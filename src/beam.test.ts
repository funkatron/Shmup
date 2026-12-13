import { expect, it, vi } from "vitest";
vi.mock("phaser", () => ({ default: {} }));
import { prepareTraces } from "./beam";

it("generates normal and damage flash textures with matching dimensions for durable traced hulls", () => {
  const context = { scale() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} };
  const sizes = new Map<string, [number, number]>();
  const scene = {
    textures: {
      createCanvas(key: string, w: number, h: number) {
        sizes.set(key, [w, h]);
        return { context, refresh() {} };
      },
    },
  };
  prepareTraces(scene as unknown as Parameters<typeof prepareTraces>[0]);
  for (const key of ["frigate", "raider", "warden", "warden-cracked", "warden-breached", "warden-critical"]) {
    expect(sizes.get(key)).toBeDefined();
    expect(sizes.get(key + "-flash")).toEqual(sizes.get(key));
  }
});
