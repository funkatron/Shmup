import { describe, expect, it } from "vitest";
import { BastionHandler, bastionKillScore } from "./bastion-handler";
import { fakeSprite, recordingContext } from "./test-context";

function roofWithGuns(...hp: number[]) {
  const handler = new BastionHandler();
  const sprites = hp.map((_, i) => fakeSprite(100 + 20 * i, 300));
  handler.bastions.set(7, {
    guns: sprites.map((sprite, i) => ({ sprite, hp: hp[i], angle: 0, cooldown: 0, charge: -1 })),
  });
  return { handler, sprites };
}

describe("bastion handler", () => {
  it("owns the guns of every installation and nothing else", () => {
    const { handler, sprites } = roofWithGuns(3, 3);
    handler.bastions.set(9, { guns: [{ sprite: fakeSprite(), hp: 3, angle: 0, cooldown: 0, charge: -1 }] });
    expect(handler.owns(sprites[1])).toBe(true);
    expect(handler.owns(handler.bastions.get(9)!.guns[0].sprite)).toBe(true);
    expect(handler.owns(fakeSprite())).toBe(false);
  });

  it("takes damage silently while a gun holds: no flash, no score", () => {
    const { handler, sprites } = roofWithGuns(3, 3);
    const { context, calls } = recordingContext();
    handler.hit(sprites[0], 2, context);
    expect(handler.bastions.get(7)!.guns[0].hp).toBe(1);
    expect(sprites[0].visible).toBe(true);
    expect(calls).toEqual([]);
  });

  it("drops a gun at zero with a blast, but scores nothing while another gun stands", () => {
    const { handler, sprites } = roofWithGuns(1, 3);
    const { context, calls } = recordingContext();
    handler.hit(sprites[0], 5, context);
    expect(handler.bastions.get(7)!.guns[0].hp).toBe(0);
    expect(sprites[0].visible).toBe(false);
    expect(calls).toEqual([
      ["invalidateTarget", sprites[0]],
      ["blast", 100, 300, "bastion"],
    ]);
  });

  it("scores and records the installation when its last gun falls", () => {
    const { handler, sprites } = roofWithGuns(0, 1);
    const { context, calls } = recordingContext();
    handler.hit(sprites[1], 1, context);
    expect(calls).toEqual([
      ["invalidateTarget", sprites[1]],
      ["blast", 120, 300, "bastion"],
      ["addScore", bastionKillScore],
      ["recordKill", "bastion"],
    ]);
  });

  it("ignores a sprite it does not own", () => {
    const { handler } = roofWithGuns(3);
    const { context, calls } = recordingContext();
    handler.hit(fakeSprite(), 5, context);
    expect(handler.bastions.get(7)!.guns[0].hp).toBe(3);
    expect(calls).toEqual([]);
  });
});
