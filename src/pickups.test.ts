import { describe, expect, it } from "vitest";
import {
  chipBanksReserve,
  chipDrop,
  chipEffect,
  chipKindOf,
  chipLeft,
  chipOrder,
  chipReached,
  chipTexture,
  loadoutComplete,
  nextChip,
  pickupRadius,
  stepChip,
  type ChipKind,
  type ChipLoadout,
} from "./pickups";

const fresh = (): ChipLoadout => ({ cannonLevel: 1, missileLevel: 0, drones: 0 });

function apply(loadout: ChipLoadout, kind: ChipKind) {
  if (loadoutComplete(loadout)) return;
  if (kind === "cannon") loadout.cannonLevel += 1;
  else if (kind === "missile") loadout.missileLevel += 1;
  else loadout.drones += 1;
}

describe("nextChip", () => {
  it("skips a full cannon track and still offers a missile", () => {
    let index = 0;
    const loadout = fresh();
    const kinds: ChipKind[] = [];
    for (let drop = 0; drop < 12; drop++) {
      const chip = nextChip(index, loadout);
      kinds.push(chip.kind);
      index = chip.nextIndex;
      apply(loadout, chip.kind);
    }
    expect(kinds).toEqual([
      "cannon",
      "missile",
      "double",
      "cannon",
      "missile",
      "double",
      "cannon",
      "missile",
      "double",
      "missile",
      "double",
      "cannon",
    ]);
    expect(loadout).toEqual({ cannonLevel: 4, missileLevel: 4, drones: 4 });
    expect(loadoutComplete(loadout)).toBe(true);
  });

  it("keeps cycling once every track is full so the pickup can bank a reserve", () => {
    const loadout = { cannonLevel: 4, missileLevel: 4, drones: 4 };
    expect(nextChip(0, loadout)).toEqual({ kind: "cannon", nextIndex: 1 });
    expect(nextChip(1, loadout)).toEqual({ kind: "missile", nextIndex: 2 });
    expect(nextChip(2, loadout)).toEqual({ kind: "double", nextIndex: 0 });
  });

  it("offers the next kind while another chip is still falling", () => {
    const first = nextChip(0, fresh());
    const second = nextChip(first.nextIndex, fresh(), [first.kind]);
    expect([first.kind, second.kind]).toEqual(["cannon", "missile"]);
  });

  it("skips a track whose last level is already falling", () => {
    const loadout = { ...fresh(), cannonLevel: 3 };
    expect(nextChip(0, loadout, ["cannon"])).toEqual({ kind: "missile", nextIndex: 2 });
    // With room for two more levels, a second chip of the kind is still worth dropping.
    expect(nextChip(0, { ...loadout, cannonLevel: 2 }, ["cannon"]).kind).toBe("cannon");
  });

  it("counts falling missile and drone chips the same way", () => {
    expect(nextChip(1, { ...fresh(), missileLevel: 3 }, ["missile"]).kind).toBe("double");
    expect(nextChip(2, { ...fresh(), drones: 3 }, ["double"]).kind).toBe("cannon");
  });

  it("keeps the kind of the chip it replaces and leaves the cycle where it was", () => {
    // The replaced cannon chip holds the last cannon level itself, so it does not count against its own kind.
    const loadout = { ...fresh(), cannonLevel: 3 };
    expect(nextChip(1, loadout, ["missile", "double", "missile"], "cannon")).toEqual({ kind: "cannon", nextIndex: 1 });
  });

  it("follows the cycle instead when the replaced chip's track has filled in the meantime", () => {
    const loadout = { ...fresh(), cannonLevel: 4 };
    expect(nextChip(1, loadout, [], "cannon")).toEqual({ kind: "missile", nextIndex: 2 });
  });

  it("names a chip's texture and reads the kind back from it", () => {
    for (const kind of chipOrder) expect(chipKindOf(chipTexture(kind))).toBe(kind);
    expect(chipKindOf("bolt")).toBeUndefined();
  });
});

describe("chip reserve rule", () => {
  it("banks a reserve only when cannon, missiles and drones are all at level 4", () => {
    expect(chipBanksReserve({ cannon: 4, missiles: 4, drones: 4 })).toBe(true);
    expect(chipBanksReserve({ cannon: 3, missiles: 4, drones: 4 })).toBe(false);
    expect(chipBanksReserve({ cannon: 4, missiles: 3, drones: 4 })).toBe(false);
    expect(chipBanksReserve({ cannon: 4, missiles: 4, drones: 3 })).toBe(false);
  });
});

describe("a falling chip", () => {
  it("starts where it was dropped, kept 8 px inside the playfield's sides, and drifts towards the centre", () => {
    expect(chipDrop(100, 60)).toEqual({ x: 100, y: 60, drift: 20 });
    expect(chipDrop(260, 60)).toEqual({ x: 260, y: 60, drift: -20 });
    expect(chipDrop(-30, 60)).toEqual({ x: 8, y: 60, drift: 20 });
    expect(chipDrop(400, 60)).toEqual({ x: 352, y: 60, drift: -20 });
  });

  it("drifts left from the exact centre", () => {
    expect(chipDrop(179.9, 60).drift).toBe(20);
    expect(chipDrop(180, 60).drift).toBe(-20);
  });

  it("falls 68 px and drifts 20 px in a second", () => {
    const chip = { x: 100, y: 60 };
    stepChip(chip, 20, 1);
    expect(chip).toEqual({ x: 120, y: 128 });
  });

  it("is collected within 30 px of the fighter's centre", () => {
    const fighter = { x: 180, y: 360 };
    expect(chipReached({ x: 210, y: 360 }, fighter)).toBe(true);
    expect(chipReached({ x: 210.1, y: 360 }, fighter)).toBe(false);
    expect(chipReached({ x: 180, y: 329.9 }, fighter)).toBe(false);
  });

  it("is gone once it is below 490", () => {
    expect(chipLeft({ x: 180, y: 490 })).toBe(false);
    expect(chipLeft({ x: 180, y: 491 })).toBe(true);
  });

  it("uses the maximum pulsing pickup outline radius", () => {
    expect(pickupRadius).toBe(15 + 3 + 4);
  });
});

describe("drone chips for the reserves", () => {
  const worn = { cannonLevel: 3, missileLevel: 3, drones: 4, reserves: 0 };

  it("keep coming in the cycle with four drones flying, until five reserves are banked", () => {
    expect(nextChip(2, worn)).toEqual({ kind: "double", nextIndex: 0 });
    expect(nextChip(2, { ...worn, reserves: 5 }).kind).toBe("cannon");
    // With every weapon full, each chip is a drone chip until the reserves are full too.
    const full = { cannonLevel: 4, missileLevel: 4, drones: 4, reserves: 2 };
    expect([0, 1, 2].map((index) => nextChip(index, full).kind)).toEqual(["double", "double", "double"]);
    expect(loadoutComplete({ ...full, reserves: 5 })).toBe(true);
  });

  it("count a drone chip already falling towards the cap", () => {
    const nearly = { cannonLevel: 4, missileLevel: 4, drones: 4, reserves: 4 };
    expect(loadoutComplete(nearly)).toBe(false);
    // One falling drone chip will bank the fifth, so the cycle carries on as when all is full.
    expect(nextChip(0, nearly, ["double"])).toEqual({ kind: "cannon", nextIndex: 1 });
  });

  it("bank a reserve with four drones flying whatever the weapon levels, and nothing past five", () => {
    const levels = { cannon: 1, missiles: 0, drones: 4, reserves: 0 };
    expect(chipEffect("double", levels)).toBe("reserve");
    expect(chipEffect("double", { ...levels, reserves: 5 })).toBe("none");
    expect(chipEffect("double", { ...levels, drones: 3 })).toBe("drone");
    expect(chipEffect("cannon", levels)).toBe("cannon");
    expect(chipEffect("cannon", { cannon: 4, missiles: 4, drones: 4, reserves: 5 })).toBe("none");
    expect(chipEffect("missile", { cannon: 4, missiles: 4, drones: 4, reserves: 4 })).toBe("reserve");
  });
});

describe("chipEffect", () => {
  it.each([
    ["cannon", { cannon: 3, missiles: 4, drones: 4 }, "cannon"],
    ["cannon", { cannon: 4, missiles: 3, drones: 4 }, "none"],
    ["missile", { cannon: 4, missiles: 3, drones: 4 }, "missile"],
    ["missile", { cannon: 3, missiles: 4, drones: 4 }, "none"],
    ["double", { cannon: 4, missiles: 4, drones: 3 }, "drone"],
    ["double", { cannon: 4, missiles: 3, drones: 4 }, "reserve"], // since 2026-12-27: four drones flying, so it banks a reserve
  ] as const)("of a %s chip at %o is %s", (kind, levels, effect) => {
    expect(chipEffect(kind, levels)).toBe(effect);
  });

  it.each(chipOrder)("of a %s chip is a reserve drone once every track is full", (kind) => {
    expect(chipEffect(kind, { cannon: 4, missiles: 4, drones: 4 })).toBe("reserve");
  });
});
