import { describe, expect, it } from "vitest";
import { bastionGunOffset, bastionRules } from "../bastion";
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

  it("sounds a hit while a gun holds, with no flash and no score", () => {
    const { handler, sprites } = roofWithGuns(3, 3);
    const { context, calls } = recordingContext();
    handler.hit(sprites[0], 2, context);
    expect(handler.bastions.get(7)!.guns[0].hp).toBe(1);
    expect(sprites[0].visible).toBe(true);
    expect(calls).toEqual([["playEnemyHit", "small"]]);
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

describe("bastion frame step", () => {
  const roof = { entry: 7, x: 100, y: 200 };

  function frame(roofs: { entry: number; x: number; y: number }[], roster = true) {
    const made: ReturnType<typeof fakeSprite>[] = [];
    return {
      made,
      frame: {
        roofs,
        roster: () => roster,
        makeGun: () => {
          const sprite = fakeSprite();
          made.push(sprite);
          return sprite;
        },
      },
    };
  }

  it("arms a new roof with its guns, each a target, below the roof's lower edge", () => {
    const handler = new BastionHandler();
    const { context, calls } = recordingContext();
    const { made, frame: f } = frame([roof]);
    handler.step(0.016, f, context);
    expect(made).toHaveLength(bastionRules.guns);
    expect(calls.filter((c) => c[0] === "addActor")).toEqual(made.map((s) => ["addActor", s]));
    expect(made.map((s) => [s.x, s.y])).toEqual(made.map((_, i) => [roof.x + bastionGunOffset(i), roof.y + 15]));
    expect(made.every((s) => s.visible)).toBe(true);
  });

  it("leaves a roof unarmed when the roster has no Bastions", () => {
    const handler = new BastionHandler();
    const { context, calls } = recordingContext();
    const { made, frame: f } = frame([roof], false);
    handler.step(0.016, f, context);
    expect(made).toEqual([]);
    expect(handler.bastions.size).toBe(0);
    expect(calls).toEqual([]);
  });

  it("keeps an armed roof's guns without asking the roster again", () => {
    const handler = new BastionHandler();
    const { context } = recordingContext();
    handler.step(0.016, frame([roof]).frame, context);
    const { made, frame: f } = frame([roof], false);
    handler.step(0.016, f, context);
    expect(made).toEqual([]);
    expect(handler.bastions.get(7)!.guns).toHaveLength(bastionRules.guns);
  });

  it("removes and destroys an installation once its roof has gone", () => {
    const handler = new BastionHandler();
    const { context, calls } = recordingContext();
    const armed = frame([roof]);
    handler.step(0.016, armed.frame, context);
    calls.length = 0;
    handler.step(0.016, frame([]).frame, context);
    expect(handler.bastions.size).toBe(0);
    expect(calls).toEqual([["removeActors", armed.made], ...armed.made.map((s) => ["invalidateTarget", s])]);
    expect(armed.made.every((s) => s.destroyed)).toBe(true);
  });

  it("fires a fan with one sound when a gun finishes charging", () => {
    const handler = new BastionHandler();
    const { context, calls } = recordingContext({ x: 100, y: 600 });
    const { frame: f } = frame([roof]);
    handler.step(0.016, f, context);
    const gun = handler.bastions.get(7)!.guns[0];
    gun.charge = 0.01;
    calls.length = 0;
    handler.step(0.016, f, context);
    expect(calls.filter((c) => c[0] === "enemyShot")).toHaveLength(bastionRules.shots);
    expect(calls.filter((c) => c[0] === "playIncoming")).toHaveLength(1);
  });

  it("draws a fallen gun's turret but neither shows nor steps it", () => {
    const handler = new BastionHandler();
    const { context, calls } = recordingContext({ x: 100, y: 600 });
    const { made, frame: f } = frame([roof]);
    handler.step(0.016, f, context);
    for (const gun of handler.bastions.get(7)!.guns) {
      gun.hp = 0;
      gun.charge = 0.01;
    }
    calls.length = 0;
    handler.step(0.016, f, context);
    expect(made.every((s) => !s.visible)).toBe(true);
    expect(calls.filter((c) => c[0] === "enemyShot" || c[0] === "playIncoming")).toEqual([]);
  });

  it("clears every installation on reset", () => {
    const handler = new BastionHandler();
    const { context } = recordingContext();
    handler.step(0.016, frame([roof]).frame, context);
    handler.reset();
    expect(handler.bastions.size).toBe(0);
  });
});
